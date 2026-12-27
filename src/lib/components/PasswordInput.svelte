<script lang="ts">
	import { Eye, EyeOff } from '@lucide/svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';

	let {
		value = $bindable(''),
		class: className = '',
		...rest
	}: Omit<HTMLInputAttributes, 'type'> = $props();

	let revealed = $state(false);
</script>

<div class="relative">
	<input
		{...rest}
		bind:value
		type={revealed ? 'text' : 'password'}
		class="input pr-11 {className}"
	/>
	<button
		type="button"
		class="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-zinc-400 transition hover:text-zinc-700 focus-visible:text-zinc-700 focus-visible:outline-none"
		onclick={() => (revealed = !revealed)}
		aria-label={revealed ? 'Hide password' : 'Show password'}
		aria-pressed={revealed}
		aria-controls={rest.id}
	>
		{#if revealed}
			<EyeOff size={18} />
		{:else}
			<Eye size={18} />
		{/if}
	</button>
</div>
