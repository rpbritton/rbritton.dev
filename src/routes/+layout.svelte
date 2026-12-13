<script lang="ts">
	import '../app.css';

	let { children } = $props();
	const year = new Date().getFullYear();
</script>

<svelte:head>
	<meta property="og:site_name" content="Ryan Britton" />
	<meta name="theme-color" media="(prefers-color-scheme: light)" content="#fafaf9" />
	<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0c0a09" />
</svelte:head>

<div class="flex min-h-dvh flex-col">
	<div class="mx-auto w-full max-w-5xl flex-1 px-6 py-10 sm:py-16">
		{@render children()}
	</div>

	<footer class="mx-auto w-full max-w-5xl px-6 pb-8 text-xs text-stone-400 dark:text-stone-600">
		<div
			class="flex items-center justify-between border-t border-stone-200 pt-4 dark:border-stone-800"
		>
			<span>© {year} Ryan Britton</span>
			<a
				href="https://github.com/rpbritton/rbritton.dev"
				class="transition-colors hover:text-stone-600 dark:hover:text-stone-300">Source</a
			>
		</div>
	</footer>
</div>
