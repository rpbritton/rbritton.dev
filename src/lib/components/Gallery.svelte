<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import type { GalleryItem } from '$lib/types';

	let {
		items,
		label = 'photo',
		layout = 'grid',
		showCaptions = false,
		showGrid = true
	}: {
		items: GalleryItem[];
		label?: string;
		layout?: 'grid' | 'justified';
		showCaptions?: boolean;
		showGrid?: boolean;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let video: HTMLVideoElement | undefined = $state();
	let index: number | null = $state(null);
	let group: GalleryItem[] | null = $state(null);

	const activeItems = $derived(group ?? items);
	const current = $derived(index === null ? null : activeItems[index]);
	const dialogWidth = $derived(
		current
			? `min(calc(100vw - 1rem), calc((100dvh - 10rem) * ${current.width / current.height}), 76rem)`
			: '76rem'
	);

	$effect(() => {
		if (index !== null && index >= activeItems.length) {
			index = activeItems.length ? 0 : null;
			if (!activeItems.length) dialog?.close();
		}
	});

	function altText(item: GalleryItem) {
		return item.title
			? [item.title, item.subtitle, item.meta].filter(Boolean).join(' — ')
			: (item.caption ?? '');
	}

	async function showDialog() {
		await tick();
		if (!dialog?.open) dialog?.showModal();
		document.documentElement.style.overflow = 'hidden';
	}

	async function open(at: number) {
		const item = items[at];
		const photos = item.photos?.length ? item.photos : null;
		group = photos;
		index = photos ? 0 : at;
		await showDialog();
	}

	export async function openPhoto(src: string) {
		const cardIndex = items.findIndex((item) =>
			item.photos ? item.photos.some((photo) => photo.src === src) : item.src === src
		);
		if (cardIndex === -1) return;

		const item = items[cardIndex];
		const photos = item.photos?.length ? item.photos : null;
		const photoIndex = photos ? photos.findIndex((photo) => photo.src === src) : -1;
		group = photos;
		index = photos ? Math.max(0, photoIndex) : cardIndex;
		await showDialog();
	}

	function close() {
		dialog?.close();
	}

	function onBackdropClick(event: MouseEvent) {
		if (event.target === dialog) close();
	}

	function onClose() {
		index = null;
		group = null;
		document.documentElement.style.overflow = '';
		video?.pause();
	}

	function step(delta: number) {
		if (index === null || activeItems.length < 2) return;
		video?.pause();
		index = (index + delta + activeItems.length) % activeItems.length;
	}

	onDestroy(() => {
		if (typeof document !== 'undefined') {
			document.documentElement.style.overflow = '';
		}
	});

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowRight') {
			event.preventDefault();
			step(1);
		} else if (event.key === 'ArrowLeft') {
			event.preventDefault();
			step(-1);
		}
	}
</script>

<div
	class={!showGrid
		? 'hidden'
		: layout === 'justified'
			? 'flex flex-wrap gap-2'
			: 'grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3'}
>
	{#each items as item, i (item.src ?? item.poster ?? item.title)}
		{@const ratio = item.width / item.height}
		<button
			type="button"
			onclick={() => open(i)}
			class="group min-w-0 text-left focus-visible:z-10"
			style={layout === 'justified' ? `flex: ${ratio} 1 ${Math.round(ratio * 220)}px;` : undefined}
			aria-label={item.photos && item.photos.length > 1
				? `Open ${item.title ?? 'photo'}, ${item.photos.length} photos`
				: `Open ${label} ${i + 1}${item.title ? `: ${item.title}` : item.caption ? `: ${item.caption}` : ''}`}
		>
			<span
				class="relative block overflow-hidden rounded-md bg-stone-100 dark:bg-stone-900"
				style={layout === 'grid' ? `aspect-ratio: ${item.width} / ${item.height};` : undefined}
			>
				{#if item.video}
					<img
						src={item.poster ?? ''}
						alt={item.caption ?? ''}
						width={item.width}
						height={item.height}
						loading="lazy"
						decoding="async"
						class="block h-auto w-full object-cover transition duration-300 group-hover:scale-[1.02]"
					/>
					<span class="absolute inset-0 grid place-items-center">
						<span
							class="grid h-11 w-11 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm"
						>
							<svg
								viewBox="0 0 24 24"
								class="ml-0.5 h-5 w-5"
								fill="currentColor"
								aria-hidden="true"
							>
								<path
									d="M8 5.14v13.72a.5.5 0 0 0 .77.42l10.29-6.86a.5.5 0 0 0 0-.84L8.77 4.72A.5.5 0 0 0 8 5.14Z"
								/>
							</svg>
						</span>
					</span>
				{:else if item.src}
					<img
						src={item.src}
						srcset={item.srcset}
						sizes="(min-width: 1024px) 30vw, (min-width: 640px) 40vw, 50vw"
						alt={altText(item)}
						width={item.width}
						height={item.height}
						loading="lazy"
						decoding="async"
						class={layout === 'justified'
							? 'block h-auto w-full transition duration-300 group-hover:scale-[1.02]'
							: 'h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]'}
					/>
				{/if}

				{#if item.photos && item.photos.length > 1}
					<span
						class="absolute top-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm"
						>{item.photos.length} photos</span
					>
				{/if}
			</span>

			{#if showCaptions && (item.title || item.subtitle || item.meta)}
				<span class="mt-2 block px-0.5">
					{#if item.title}
						<span class="line-clamp-2 block text-sm font-medium">{item.title}</span>
					{/if}
					{#if item.subtitle}
						<span class="block truncate text-xs text-stone-500 dark:text-stone-400"
							>{item.subtitle}</span
						>
					{/if}
					{#if item.meta}
						<span class="block truncate text-xs text-stone-400 dark:text-stone-500"
							>{item.meta}</span
						>
					{/if}
				</span>
			{/if}
		</button>
	{/each}
</div>

<dialog
	bind:this={dialog}
	onclick={onBackdropClick}
	onclose={onClose}
	onkeydown={onKeydown}
	aria-label={`${label} viewer`}
	class="m-auto max-w-[calc(100vw_-_1rem)] rounded-lg border border-stone-200 bg-white p-0 text-stone-900 shadow-2xl backdrop:bg-black/85 backdrop:backdrop-blur-sm dark:border-stone-800 dark:bg-stone-950 dark:text-stone-100"
	style={`width: ${dialogWidth};`}
>
	{#if current}
		<div class="relative flex max-h-[calc(100dvh_-_1rem)] flex-col">
			<div class="relative flex min-h-0 items-center justify-center bg-stone-950/95">
				{#if current.video}
					<!-- svelte-ignore a11y_media_has_caption (the demo has no audio) -->
					<video
						bind:this={video}
						src={current.video}
						poster={current.poster}
						controls
						playsinline
						class="max-h-[calc(100dvh_-_10rem)] w-full"
					></video>
				{:else}
					<img
						src={current.src ?? ''}
						width={current.width}
						height={current.height}
						alt={altText(current)}
						class="max-h-[calc(100dvh_-_10rem)] w-auto max-w-full object-contain"
					/>
				{/if}

				<button
					type="button"
					onclick={close}
					class="absolute top-3 right-3 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70"
					aria-label="Close"
				>
					<svg
						viewBox="0 0 24 24"
						class="h-5 w-5"
						fill="none"
						stroke="currentColor"
						stroke-width="1.75"
						stroke-linecap="round"
						aria-hidden="true"
					>
						<path d="M6 6l12 12M18 6 6 18" />
					</svg>
				</button>

				{#if activeItems.length > 1}
					<button
						type="button"
						onclick={() => step(-1)}
						class="absolute top-1/2 left-2 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/65"
						aria-label="Previous"
					>
						<svg
							viewBox="0 0 24 24"
							class="h-5 w-5"
							fill="none"
							stroke="currentColor"
							stroke-width="1.75"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<path d="m15 18-6-6 6-6" />
						</svg>
					</button>
					<button
						type="button"
						onclick={() => step(1)}
						class="absolute top-1/2 right-2 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/65"
						aria-label="Next"
					>
						<svg
							viewBox="0 0 24 24"
							class="h-5 w-5"
							fill="none"
							stroke="currentColor"
							stroke-width="1.75"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<path d="m9 18 6-6-6-6" />
						</svg>
					</button>
				{/if}
			</div>

			<div class="flex items-start justify-between gap-6 px-4 py-3 text-sm">
				<div class="min-w-0">
					{#if current.title}
						<p class="font-medium">{current.title}</p>
						{#if current.subtitle}
							<p class="mt-0.5 text-stone-600 dark:text-stone-300">{current.subtitle}</p>
						{/if}
						{#if current.meta}
							<p class="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{current.meta}</p>
						{/if}
					{:else}
						<p class="text-stone-600 dark:text-stone-300">{current.caption ?? ''}</p>
					{/if}
					{#if current.mapUrl}
						<a
							href={current.mapUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="mt-1 inline-flex items-center gap-1 text-xs text-stone-500 underline decoration-stone-300 underline-offset-4 transition-colors hover:text-stone-900 hover:decoration-stone-900 dark:text-stone-400 dark:decoration-stone-700 dark:hover:text-stone-100 dark:hover:decoration-stone-300"
						>
							View on map
							<svg
								class="h-3 w-3"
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
					{/if}
				</div>
				<span class="shrink-0 tabular-nums text-stone-400 dark:text-stone-500"
					>{(index ?? 0) + 1} / {activeItems.length}</span
				>
			</div>
		</div>
	{/if}
</dialog>
