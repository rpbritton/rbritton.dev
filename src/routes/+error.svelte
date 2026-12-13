<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>Not found — Ryan Britton</title>
</svelte:head>

<div class="mx-auto max-w-xl py-16 text-center">
	<p class="font-mono text-xs tracking-widest text-stone-400 uppercase">{page.status}</p>
	<h1 class="mt-3 text-2xl font-semibold tracking-tight">Nothing here</h1>
	<p class="mt-2 text-sm text-stone-500 dark:text-stone-400">
		The page you are looking for does not exist.
	</p>
	<a
		href="/"
		class="mt-6 inline-block text-sm underline decoration-stone-300 underline-offset-4 transition-colors hover:decoration-stone-900 dark:decoration-stone-700 dark:hover:decoration-stone-300"
		>Back home</a
	>
</div>
