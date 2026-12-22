<script lang="ts">
	import { enhance } from '$app/forms';
	import { CalendarDays, ChevronRight, MapPin, Pencil, Trash, Wallet } from '@lucide/svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import PeopleModal from '#lib/components/PeopleModal.svelte';
	import { submitThen } from '#lib/enhance.ts';
	import { formatCost, formatEventDate } from '#lib/format.ts';
	import { imageUrl } from '#lib/images.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const e = $derived(data.event);

	let attendeesOpen = $state(false);
	const stack = $derived(data.participants.slice(0, 5));
	const canJoin = $derived(e.status === 'published' && !data.past && !data.isOrganizer);
</script>

<svelte:head><title>Alumap - {e.title}</title></svelte:head>

<a href="/events" class="text-sm text-zinc-500 hover:text-zinc-800">← All events</a>

{#if e.status === 'pending'}
	<div class="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
		This event is waiting for review by admins and is visible only to you and admins.
	</div>
{/if}

{#snippet facts(iconSize: number)}
	<div class="flex items-center gap-2.5">
		<CalendarDays size={iconSize} class="shrink-0 text-brand-600" />{formatEventDate(e.startsAt)}
	</div>
	<a href="/?lat={e.locationLat}&lng={e.locationLng}&zoom=10" class="flex min-w-0 items-center gap-2.5 hover:text-brand-700">
		<MapPin size={iconSize} class="shrink-0 text-brand-600" /><span class="min-w-0 wrap-anywhere">{[e.address, e.locationName].filter(Boolean).join(', ')}</span>
	</a>
	<div class="flex items-center gap-2.5"><Wallet size={iconSize} class="shrink-0 text-brand-600" />{formatCost(e.cost)}</div>
{/snippet}

<article class="mt-4">
	<h1 class="text-2xl font-bold tracking-tight wrap-anywhere sm:text-3xl">{e.title}</h1>

	<!-- phones: a small image on the left with the action under it, properties on the right -->
	<div class="mt-3 flex items-start gap-3 sm:hidden">
		<div class="flex w-28 shrink-0 flex-col gap-2">
			<div class="aspect-square w-full overflow-hidden rounded-2xl">
				{#if e.imageId}
					<img src={imageUrl(e.imageId)} alt="" class="size-full bg-zinc-100 object-cover {data.past ? 'grayscale' : ''}" />
				{:else}
					<div class="flex size-full items-center justify-center bg-brand-50 text-brand-500"><CalendarDays size={28} /></div>
				{/if}
			</div>
			{#if canJoin}
				<form method="POST" action={data.joined ? '?/leave' : '?/join'} use:enhance={submitThen()} class="w-full">
					{#if data.joined}
						<button class="btn-secondary w-full">Exit</button>
					{:else}
						<button class="btn-primary w-full">Attend</button>
					{/if}
				</form>
			{/if}
		</div>
		<div class="min-w-0 flex-1 space-y-1.5 text-sm leading-snug text-zinc-700">
			{@render facts(16)}
		</div>
	</div>

	<!-- tablets and up: properties and the action on the left, the image on the right -->
	<header class="mt-3 hidden sm:flex sm:items-start sm:gap-6">
		<div class="flex min-w-0 flex-1 flex-col">
			<div class="space-y-1.5 text-zinc-700">
				{@render facts(18)}
			</div>
			{#if canJoin}
				<form method="POST" action={data.joined ? '?/leave' : '?/join'} use:enhance={submitThen()} class="mt-4 sm:mt-auto sm:pt-4">
					{#if data.joined}
						<button class="btn-secondary">Exit</button>
					{:else}
						<button class="btn-primary">Attend</button>
					{/if}
				</form>
			{/if}
			{#if e.description}
				<div class="rich-text mt-6 text-zinc-800">{@html e.description}</div>
			{/if}
		</div>
		<div class="aspect-square w-52 shrink-0 overflow-hidden rounded-2xl">
			{#if e.imageId}
				<img src={imageUrl(e.imageId)} alt="" class="size-full bg-zinc-100 object-cover {data.past ? 'grayscale' : ''}" />
			{:else}
				<div class="flex size-full items-center justify-center bg-brand-50 text-brand-500"><CalendarDays size={36} /></div>
			{/if}
		</div>
	</header>

	{#if e.description}
		<div class="rich-text mt-6 text-zinc-800 sm:hidden">{@html e.description}</div>
	{/if}

	<div class="mt-6 flex items-center gap-3 text-sm">
		<!-- the main organizer is the leftmost avatar, on top of the others -->
		<span class="flex shrink-0 -space-x-2.5">
			{#each data.organizers as o, i (o.id)}
				<span class="relative rounded-full ring-2 ring-white" style="z-index:{data.organizers.length - i}">
					<Avatar user={o} size={36} />
				</span>
			{/each}
		</span>
		<span class="text-zinc-500">
			Organized by
			{#each data.organizers as o, i (o.id)}<a href="/u/{o.nanoId}" class="font-medium text-zinc-900 hover:underline">{o.firstName} {o.lastName}</a>{i < data.organizers.length - 1 ? ', ' : ''}{/each}
		</span>
	</div>

	{#if data.participants.length}
		<!-- phones: one button with the count, a few avatars and a chevron, opens the full list -->
		<button
			class="mt-8 flex w-full items-center gap-3 rounded-2xl bg-zinc-100 px-4 py-3 text-left active:bg-zinc-200 sm:hidden"
			onclick={() => (attendeesOpen = true)}
		>
			<span class="flex-1 font-semibold">{data.participants.length} attendees</span>
			<span class="flex -space-x-2">
				{#each stack as p (p.id)}
					<Avatar user={p} size={32} class="ring-2 ring-zinc-100" />
				{/each}
			</span>
			<ChevronRight size={22} class="text-zinc-500" />
		</button>

		<h2 class="mt-8 mb-3 hidden font-semibold sm:block">Attendees</h2>
		<div class="hidden flex-wrap gap-2 sm:flex">
			{#each data.participants as p (p.id)}
				<a href="/u/{p.nanoId}" class="flex items-center gap-2 rounded-full bg-zinc-50 py-1 pr-3 pl-1 text-sm hover:bg-zinc-100">
					<Avatar user={p} size={28} />{p.firstName} {p.lastName}
				</a>
			{/each}
		</div>

		<PeopleModal bind:open={attendeesOpen} title="Attendees" people={data.participants} />
	{/if}
</article>

{#if data.canEdit}
	<div class="mt-8 flex flex-wrap gap-2 border-t border-zinc-100 pt-5">
		<a href="/events/{e.nanoId}/edit" class="btn-secondary"><Pencil size={16} />Edit</a>
		{#if data.isAdmin && e.status === 'pending'}
			<form method="POST" action="?/publish" use:enhance={submitThen()}><button class="btn-primary">Publish</button></form>
		{/if}
		<form method="POST" action="?/delete" use:enhance>
			<button class="btn-danger" onclick={(ev) => !confirm('Delete this event?') && ev.preventDefault()}><Trash size={16} />Delete</button>
		</form>
	</div>
{/if}
