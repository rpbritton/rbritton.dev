<script lang="ts">
	import EmailLink from '$lib/components/EmailLink.svelte';
	import { projects } from '$lib/data/projects';
</script>

<svelte:head>
	<title>Ryan Britton</title>
	<meta
		name="description"
		content="Ryan Britton — software engineer. Projects, keyboard builds, and a searchable birding gallery."
	/>
</svelte:head>

<div class="mx-auto max-w-xl">
	<header class="flex flex-col items-center text-center">
		<img
			src="/avatar.webp"
			alt=""
			width="88"
			height="88"
			class="h-22 w-22 rounded-full border border-stone-200/80 object-cover dark:border-stone-800"
		/>
		<h1 class="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">Ryan Britton</h1>
		<nav
			class="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-stone-500 dark:text-stone-400"
			aria-label="Contact"
		>
			<a
				href="https://github.com/rpbritton"
				class="transition-colors hover:text-stone-900 dark:hover:text-stone-100">GitHub</a
			>
			<span class="text-stone-300 dark:text-stone-700" aria-hidden="true">·</span>
			<a
				href="https://www.linkedin.com/in/ryan-britton-698a31182"
				class="transition-colors hover:text-stone-900 dark:hover:text-stone-100">LinkedIn</a
			>
			<span class="text-stone-300 dark:text-stone-700" aria-hidden="true">·</span>
			<EmailLink />
		</nav>
	</header>

	<section class="mt-14" aria-labelledby="projects-heading">
		<h2
			id="projects-heading"
			class="text-xs font-medium tracking-[0.16em] text-stone-400 uppercase dark:text-stone-500"
		>
			Projects
		</h2>

		<ul
			class="mt-3 divide-y divide-stone-200/80 border-t border-stone-200/80 dark:divide-stone-800 dark:border-stone-800"
		>
			{#each projects as project (project.title)}
				<li>
					{#if project.href}
						<a
							href={project.href}
							target={project.external ? '_blank' : undefined}
							rel={project.external ? 'noopener noreferrer' : undefined}
							class="group -mx-3 flex items-start justify-between gap-4 rounded-lg px-3 py-4 transition-colors hover:bg-stone-100 dark:hover:bg-stone-900"
						>
							<span class="min-w-0">
								<span class="flex items-center gap-1.5 font-medium">
									{project.title}
									{#if project.external}
										<svg
											class="h-3.5 w-3.5 text-stone-400 transition-colors group-hover:text-stone-600 dark:text-stone-500 dark:group-hover:text-stone-300"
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
									{/if}
								</span>
								<span class="mt-1 block text-sm leading-relaxed text-stone-500 dark:text-stone-400">
									{project.description}
								</span>
							</span>
						</a>
					{:else}
						<div class="-mx-3 px-3 py-4">
							<div class="font-medium">{project.title}</div>
							<p class="mt-1 text-sm leading-relaxed text-stone-500 dark:text-stone-400">
								{project.description}
							</p>
							{#if project.links}
								<div class="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
									{#each project.links as link (link.href)}
										<a
											href={link.href}
											class="underline decoration-stone-300 underline-offset-4 transition-colors hover:decoration-stone-900 dark:decoration-stone-600 dark:hover:decoration-stone-200"
										>
											{link.label}
										</a>
									{/each}
								</div>
							{/if}
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	</section>

	<noscript>
		<p class="mt-8 text-sm text-stone-500 dark:text-stone-400">
			The email link needs JavaScript. You can also reach me on
			<a class="underline underline-offset-4" href="https://github.com/rpbritton">GitHub</a>.
		</p>
	</noscript>
</div>
