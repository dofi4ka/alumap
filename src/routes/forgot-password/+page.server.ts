import { fail, redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { createSession, hashPassword } from '#lib/server/auth.ts';
import { db, sessions, userCodes, users, type User } from '#lib/server/db/index.ts';
import { sendVerificationCode } from '#lib/server/email.ts';
import { asString, email, formValues, parseForm, text, value } from '#lib/server/validation.ts';
import { sendTelegramCode } from '#lib/server/telegram.ts';
import { issueUserCode, verifyUserCode } from '#lib/server/user-codes.ts';
import type { Actions } from './$types';

type Channel = 'email' | 'telegram';

const emailForm = z.object({ email });

const resetForm = z
	.object({
		email,
		channel: z.enum(['email', 'telegram']).catch('email'),
		password: z.string().min(8, 'Password must be at least 8 characters'),
		passwordRepeat: z.string().default('')
	})
	.refine((v) => v.password === v.passwordRepeat, "Passwords don't match");

/** Main email first, then the verified Innopolis address (only stored after verification). */
const findUser = async (email: string) =>
	(await db.select().from(users).where(eq(users.email, email)))[0] ??
	(await db.select().from(users).where(eq(users.ssoEmail, email)))[0] ??
	null;

async function sendResetCode(user: User, to: string): Promise<Channel> {
	const code = await issueUserCode({ userId: user.id, purpose: 'password-reset', email: to });
	if (user.telegramId && (await sendTelegramCode(user.telegramId, code))) return 'telegram';
	await sendVerificationCode(to, code, 'password-reset');
	return 'email';
}

export const actions: Actions = {
	start: async ({ request }) => {
		const parsed = parseForm(await request.formData(), emailForm);
		if (!parsed.ok) return fail(400, { email: asString(parsed.values.email), error: parsed.error });
		const email = parsed.data.email;

		const user = await findUser(email);
		let channel: Channel = 'email';
		if (user) {
			try {
				channel = await sendResetCode(user, email);
			} catch (e) {
				console.error('[password reset]', e);
				return fail(400, { email, error: 'Could not send the code, try again later' });
			}
		}
		return { step: 'verify' as const, email, channel };
	},

	/** Goes back to the email step, keeping what the user typed so a typo is easy to fix. */
	change: async ({ request }) => {
		const email = asString(formValues(await request.formData()).email).toLowerCase();
		return { email };
	},

	resend: async ({ request }) => {
		const email = asString(formValues(await request.formData()).email).toLowerCase();
		const user = await findUser(email);
		if (!user) return { step: 'verify' as const, email, channel: 'email' as const, resent: true };
		try {
			const channel = await sendResetCode(user, email);
			return { step: 'verify' as const, email, channel, resent: true };
		} catch (e) {
			console.error('[password reset]', e);
			return fail(400, {
				step: 'verify' as const,
				email,
				channel: 'email' as const,
				error: 'Could not send the code, try again later'
			});
		}
	},

	reset: async ({ request, cookies }) => {
		const fd = await request.formData();
		const parsed = parseForm(fd, resetForm);
		const email = asString(parsed.values.email).toLowerCase();
		const channel: Channel = asString(parsed.values.channel) === 'telegram' ? 'telegram' : 'email';
		const err = (error: string) =>
			fail(400, {
				step: 'verify' as const,
				email,
				channel,
				error
			});

		if (!parsed.ok) return err(parsed.error);
		const { password } = parsed.data;

		const user = await findUser(email);
		if (!user) return err('The code is invalid or has expired');
		const check = await verifyUserCode(
			user.id,
			'password-reset',
			value(fd, 'code', text(10)) ?? null
		);
		if (!check.ok) return err(check.error);

		await db.transaction(async (tx) => {
			await tx
				.update(users)
				.set({ passwordHash: await hashPassword(password) })
				.where(eq(users.id, user.id));
			// a reset signs out every other device
			await tx.delete(sessions).where(eq(sessions.userId, user.id));
			await tx
				.delete(userCodes)
				.where(and(eq(userCodes.userId, user.id), eq(userCodes.purpose, 'password-reset')));
		});
		await createSession(cookies, user.id);
		redirect(303, '/');
	}
};
