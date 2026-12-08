import { error, fail, type ActionFailure } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, projects, type Project, type User } from './db/index.ts';
import { httpUrl, integer, parseForm, required } from './validation.ts';
import { publicId } from './ids.ts';
import { deleteImage, saveImage } from './images.ts';
import { richTextFromForm } from './rich-text.ts';

const projectForm = z.object({
	title: required(120, 'Title is required'),
	donationUrl: httpUrl(500, 'Invalid donation link'),
	fundraisingGoal: integer.refine(
		(v) => v === null || (v >= 0 && v <= 1_000_000_000),
		'Invalid fundraising goal'
	)
});

export async function getProject(nanoId: string, viewer: User) {
	const project = (await db.select().from(projects).where(eq(projects.nanoId, nanoId)))[0];
	if (!project) error(404, 'Project not found');
	const canEdit = viewer.isAdmin || project.ownerId === viewer.id;
	if (project.status !== 'published' && !canEdit) error(404, 'Project not found');
	return { project, canEdit };
}

export async function deleteProject(project: Project) {
	await db.delete(projects).where(eq(projects.id, project.id));
	await deleteImage(project.imageId);
}

/**
 * Creates (project = null) or updates a project from form data.
 * Same review flow as events: users' projects go to moderation after every change, admins' are published.
 */
export async function saveProject(
	fd: FormData,
	user: User,
	project: Project | null
): Promise<Project | ActionFailure<{ error: string }>> {
	const parsed = parseForm(fd, projectForm);
	if (!parsed.ok) return fail(400, { error: parsed.error });
	const description = richTextFromForm(fd, 'description', 5000);
	if ('error' in description) return fail(400, { error: description.error });

	let imageId: string | null;
	try {
		imageId = await saveImage(fd.get('image'), 'project');
	} catch (e) {
		return fail(400, { error: (e as Error).message });
	}

	const values = {
		title: parsed.data.title,
		description: description.html,
		donationUrl: parsed.data.donationUrl,
		fundraisingGoal: parsed.data.fundraisingGoal || null
	};

	if (!project) {
		const [created] = await db
			.insert(projects)
			.values({
				...values,
				imageId,
				nanoId: publicId(),
				ownerId: user.id,
				status: user.isAdmin ? 'published' : 'pending'
			})
			.returning();
		return created;
	}

	const removeImage = fd.get('removeImage') === 'on';
	const [updated] = await db
		.update(projects)
		.set({
			...values,
			imageId: imageId ?? (removeImage ? null : project.imageId),
			status: user.isAdmin ? project.status : 'pending'
		})
		.where(eq(projects.id, project.id))
		.returning();
	if (imageId || removeImage) await deleteImage(project.imageId);
	return updated;
}
