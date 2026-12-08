import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { checkPassword, createSession } from '#lib/server/auth.ts';
import { db, users } from '#lib/server/db/index.ts';
import { asString, email, parseForm } from '#lib/server/validation.ts';
import type { Actions } from './$types';

const loginForm = z.object({ email, password: z.string().default('') });

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const parsed = parseForm(await request.formData(), loginForm);
		if (!parsed.ok) return fail(400, { email: asString(parsed.values.email), error: parsed.error });
		const { email: address, password } = parsed.data;

		const user = (await db.select().from(users).where(eq(users.email, address)))[0];
		if (!user || !(await checkPassword(password, user.passwordHash))) {
			return fail(400, { email: address, error: 'Wrong email or password' });
		}
		await createSession(cookies, user.id);
		redirect(303, '/');
	}
};
