import { error, fail, type ActionFailure } from '@sveltejs/kit';
import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import { z } from 'zod';
import {
	db,
	eventOrganizers,
	eventParticipants,
	events,
	users,
	type Event,
	type User
} from './db/index.ts';
import { city, dateTime, integer, list, parseForm, required, text } from './validation.ts';
import { publicId } from './ids.ts';
import { deleteImage, saveImage } from './images.ts';
import { richTextFromForm } from './rich-text.ts';
import { notifyEventPublished } from './notifications.ts';

const eventForm = z.object({
	title: required(120, 'Title is required'),
	startsAt: text(16).refine(
		(v): v is string => v !== null && dateTime.test(v),
		'Set date and time'
	),
	cost: integer.refine((v) => v === null || (v >= 0 && v <= 10_000_000), 'Invalid price'),
	address: text(200),
	coOrganizers: list(integer).transform((ids) => ids.filter((id): id is number => id !== null))
});

/** Deletes the event (attendees cascade) and its picture. */
export async function deleteEvent(event: Event) {
	await db.delete(events).where(eq(events.id, event.id));
	await deleteImage(event.imageId);
}

const personColumns = {
	id: users.id,
	nanoId: users.nanoId,
	firstName: users.firstName,
	lastName: users.lastName,
	avatarId: users.avatarId,
	headline: users.headline
};

/** Co-organizers of an event (without the main organizer). */
export const getCoOrganizers = async (eventId: number) =>
	await db
		.select(personColumns)
		.from(eventOrganizers)
		.innerJoin(users, eq(users.id, eventOrganizers.userId))
		.where(eq(eventOrganizers.eventId, eventId))
		.orderBy(asc(users.firstName));

/** Main organizer or co-organizer: organizers don't attend their own events. */
export const isOrganizer = async (event: Event, userId: number) => {
	if (event.ownerId === userId) return true;
	const row = (
		await db
			.select({ id: eventOrganizers.userId })
			.from(eventOrganizers)
			.where(and(eq(eventOrganizers.eventId, event.id), eq(eventOrganizers.userId, userId)))
	)[0];
	return !!row;
};

/** Replaces co-organizers with the given users: only approved, not banned, not the main organizer. */
async function setCoOrganizers(event: Event, userIds: number[]) {
	const valid = userIds.length
		? await db
				.select({ id: users.id })
				.from(users)
				.where(
					and(
						inArray(users.id, userIds.slice(0, 20)),
						eq(users.isApproved, true),
						eq(users.isBanned, false),
						ne(users.id, event.ownerId)
					)
				)
		: [];
	await db.transaction(async (tx) => {
		await tx.delete(eventOrganizers).where(eq(eventOrganizers.eventId, event.id));
		for (const { id } of valid) {
			await tx.insert(eventOrganizers).values({ eventId: event.id, userId: id });
			// organizers are not attendees
			await tx
				.delete(eventParticipants)
				.where(and(eq(eventParticipants.eventId, event.id), eq(eventParticipants.userId, id)));
		}
	});
}

export async function getEvent(nanoId: string, viewer: User) {
	const event = (await db.select().from(events).where(eq(events.nanoId, nanoId)))[0];
	if (!event) error(404, 'Event not found');
	const canEdit = viewer.isAdmin || event.ownerId === viewer.id;
	if (event.status !== 'published' && !canEdit) error(404, 'Event not found');
	return { event, canEdit };
}

/**
 * Creates (event = null) or updates an event from form data.
 * Events of regular users go to moderation after every change, admins' events are published right away.
 */
export async function saveEvent(
	fd: FormData,
	user: User,
	event: Event | null
): Promise<Event | ActionFailure<{ error: string }>> {
	const parsed = parseForm(fd, eventForm);
	if (!parsed.ok) return fail(400, { error: parsed.error });
	const loc = parseForm(fd, city);
	if (!loc.ok) return fail(400, { error: loc.error });
	const description = richTextFromForm(fd, 'description', 5000);
	if ('error' in description) return fail(400, { error: description.error });

	let imageId: string | null;
	try {
		imageId = await saveImage(fd.get('image'), 'event');
	} catch (e) {
		return fail(400, { error: (e as Error).message });
	}

	const values = {
		title: parsed.data.title,
		startsAt: parsed.data.startsAt,
		cost: parsed.data.cost || null,
		description: description.html,
		address: parsed.data.address,
		locationName: loc.data.name,
		locationLat: loc.data.lat,
		locationLng: loc.data.lng
	};

	const coOrganizers = parsed.data.coOrganizers;

	if (!event) {
		const [created] = await db
			.insert(events)
			.values({
				...values,
				imageId,
				nanoId: publicId(),
				ownerId: user.id,
				status: user.isAdmin ? 'published' : 'pending'
			})
			.returning();
		await setCoOrganizers(created, coOrganizers);
		if (created.status === 'published') await notifyEventPublished(created);
		return created;
	}

	const removeImage = fd.get('removeImage') === 'on';
	const [updated] = await db
		.update(events)
		.set({
			...values,
			imageId: imageId ?? (removeImage ? null : event.imageId),
			status: user.isAdmin ? event.status : 'pending'
		})
		.where(eq(events.id, event.id))
		.returning();
	await setCoOrganizers(updated, coOrganizers);
	if (imageId || removeImage) await deleteImage(event.imageId);
	return updated;
}
