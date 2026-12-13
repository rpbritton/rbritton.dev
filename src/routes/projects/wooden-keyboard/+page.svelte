<script lang="ts">
	import Gallery from '$lib/components/Gallery.svelte';
	import keyboards from '$lib/data/keyboards.json';

	const gallery = keyboards.wooden;
</script>

<svelte:head>
	<title>Wooden Keyboard — Ryan Britton</title>
	<meta name="description" content={gallery.description} />
</svelte:head>

<div class="mx-auto max-w-5xl">
	<nav class="mb-8 text-sm text-stone-500 dark:text-stone-400" aria-label="Breadcrumb">
		<a href="/" class="transition-colors hover:text-stone-900 dark:hover:text-stone-100"
			>← Ryan Britton</a
		>
	</nav>

	<header class="mb-8 max-w-2xl">
		<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">{gallery.title}</h1>
		<p class="mt-2 text-sm leading-relaxed text-stone-500 dark:text-stone-400">
			{gallery.description}
		</p>
		<a
			href={gallery.repo}
			target="_blank"
			rel="noopener noreferrer"
			class="mt-3 inline-flex items-center gap-1 text-sm text-stone-500 underline decoration-stone-300 underline-offset-4 transition-colors hover:text-stone-900 hover:decoration-stone-900 dark:text-stone-400 dark:decoration-stone-700 dark:hover:text-stone-100 dark:hover:decoration-stone-300"
		>
			Designs and firmware on GitHub
			<svg
				class="h-3.5 w-3.5"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.75"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M7 17 17 7M8 7h9v9" />
			</svg>
		</a>
	</header>

	<Gallery items={gallery.items} label="photo" />
</div>
