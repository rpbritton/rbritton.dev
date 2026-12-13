<script lang="ts">
	import BirdMap from '$lib/components/BirdMap.svelte';
	import Gallery from '$lib/components/Gallery.svelte';
	import birds from '$lib/data/birds.json';

	const dateFormat = new Intl.DateTimeFormat('en', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
	const longDateFormat = new Intl.DateTimeFormat('en', {
		month: 'long',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
	const timeFormat = new Intl.DateTimeFormat('en', {
		hour: 'numeric',
		minute: '2-digit',
		timeZone: 'UTC'
	});

	function fold(value: string) {
		return value
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase();
	}

	type PhotoItem = {
		src: string;
		srcset: string;
		width: number;
		height: number;
		title: string;
		subtitle: string;
		meta: string;
		caption: string;
		mapUrl?: string;
		thumb: string;
		latitude: number | null;
		longitude: number | null;
		rawSpecies: string;
		speciesKey: string;
		search: string;
	};

	type SpeciesCard = PhotoItem & { photos: PhotoItem[] };
	type GalleryApi = { openPhoto: (src: string) => void };

	const allPhotos: PhotoItem[] = birds.photos.map((photo) => {
		const taken = new Date(photo.takenAt ?? `${photo.date}T12:00:00Z`);
		const date = dateFormat.format(taken);
		const longDate = longDateFormat.format(taken);
		const time = photo.time ? timeFormat.format(taken) : '';
		const when = [date, time].filter(Boolean).join(' · ');
		const rawSpecies = photo.species;
		const title = rawSpecies || 'Unidentified bird';
		const subtitle = photo.location;
		const mapUrl =
			typeof photo.latitude === 'number' && typeof photo.longitude === 'number'
				? `https://www.openstreetmap.org/?mlat=${photo.latitude}&mlon=${photo.longitude}#map=10/${photo.latitude}/${photo.longitude}`
				: undefined;
		const speciesKey = rawSpecies
			? `species:${fold(rawSpecies).replace(/\s+/g, ' ').trim()}`
			: `unidentified:${photo.id}`;

		return {
			src: photo.src,
			srcset: photo.srcset,
			width: photo.width,
			height: photo.height,
			title,
			subtitle,
			meta: when,
			caption: [subtitle, when].filter(Boolean).join(' · '),
			mapUrl,
			thumb: photo.src.replace('-1600.webp', '-400.webp'),
			latitude: photo.latitude,
			longitude: photo.longitude,
			rawSpecies,
			speciesKey,
			search: fold(
				[rawSpecies, title, photo.location, date, longDate, time, photo.date]
					.filter(Boolean)
					.join(' ')
			)
		};
	});

	function titleScore(value: string) {
		return (value.match(/[A-Z]/g) ?? []).length;
	}

	function groupPhotos(photos: PhotoItem[]): SpeciesCard[] {
		const groups = new Map<string, { photos: PhotoItem[]; names: Map<string, number> }>();

		for (const photo of photos) {
			let group = groups.get(photo.speciesKey);
			if (!group) {
				group = { photos: [], names: new Map() };
				groups.set(photo.speciesKey, group);
			}
			group.photos.push(photo);
			if (photo.rawSpecies) {
				group.names.set(photo.rawSpecies, (group.names.get(photo.rawSpecies) ?? 0) + 1);
			}
		}

		return [...groups.values()].map((group) => {
			let title = 'Unidentified bird';
			let best = 0;
			for (const [name, count] of group.names) {
				if (count > best || (count === best && titleScore(name) > titleScore(title))) {
					title = name;
					best = count;
				}
			}
			const photos = group.photos.map((photo) => ({ ...photo, title }));
			const cover = photos[0];
			return { ...cover, title, photos };
		});
	}

	const photoCount = allPhotos.length;
	const speciesCount = new Set(
		allPhotos.filter((photo) => photo.rawSpecies).map((photo) => photo.speciesKey)
	).size;

	let query = $state('');
	let searchInput: HTMLInputElement | undefined = $state();
	let view: 'grid' | 'map' = $state('grid');
	let gallery = $state<GalleryApi>();

	const matchingPhotos = $derived.by(() => {
		const needle = fold(query.trim());
		return needle ? allPhotos.filter((photo) => photo.search.includes(needle)) : allPhotos;
	});

	const filteredGroups = $derived(groupPhotos(matchingPhotos));
	const filteredPhotoCount = $derived(matchingPhotos.length);

	function onWindowKeydown(event: KeyboardEvent) {
		if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
		const target = event.target as HTMLElement | null;
		if (
			target?.closest('input, textarea, select, [contenteditable="true"]') ||
			target?.closest('dialog[open]')
		) {
			return;
		}
		event.preventDefault();
		searchInput?.focus();
	}
</script>

<svelte:head>
	<title>Birding — Ryan Britton</title>
	<meta
		name="description"
		content="Photos of birds I have seen, with the species, place, date, and time noted."
	/>
</svelte:head>

<svelte:window onkeydown={onWindowKeydown} />

<div class="mx-auto max-w-5xl">
	<nav class="mb-8 text-sm text-stone-500 dark:text-stone-400" aria-label="Breadcrumb">
		<a href="/" class="transition-colors hover:text-stone-900 dark:hover:text-stone-100"
			>← Ryan Britton</a
		>
	</nav>

	<header class="mb-8 max-w-2xl">
		<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">Birding</h1>
		<p class="mt-2 text-sm leading-relaxed text-stone-500 dark:text-stone-400">
			{photoCount} photos of {speciesCount} species, with the place, date, and time noted. The full album
			lives on
			<a
				href={birds.album}
				target="_blank"
				rel="noopener noreferrer"
				class="underline decoration-stone-300 underline-offset-4 transition-colors hover:text-stone-900 hover:decoration-stone-900 dark:decoration-stone-700 dark:hover:text-stone-100 dark:hover:decoration-stone-300"
				>Google Photos</a
			>.
		</p>
	</header>

	<div
		class="sticky top-0 z-20 -mx-6 mb-6 border-b border-stone-200/80 bg-stone-50/90 px-6 py-3 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90"
	>
		<label class="relative block">
			<span class="sr-only">Search photos by species, place, or date</span>
			<svg
				class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-stone-500"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.75"
				stroke-linecap="round"
				aria-hidden="true"
			>
				<circle cx="11" cy="11" r="7" />
				<path d="m20 20-3.5-3.5" />
			</svg>
			<input
				bind:this={searchInput}
				bind:value={query}
				type="search"
				placeholder="Search species, place, or date"
				autocomplete="off"
				spellcheck="false"
				aria-keyshortcuts="/"
				class="w-full rounded-lg border border-stone-200 bg-white py-2 pr-9 pl-9 text-sm text-stone-900 shadow-sm placeholder:text-stone-400 focus:border-stone-400 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-stone-600"
			/>
			{#if query}
				<button
					type="button"
					onclick={() => (query = '')}
					class="absolute top-1/2 right-2 grid h-7 w-7 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
					aria-label="Clear search"
				>
					<svg
						viewBox="0 0 24 24"
						class="h-4 w-4"
						fill="none"
						stroke="currentColor"
						stroke-width="1.75"
						stroke-linecap="round"
						aria-hidden="true"
					>
						<path d="M6 6l12 12M18 6 6 18" />
					</svg>
				</button>
			{/if}
		</label>
		<div class="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
			<p class="text-xs text-stone-500 dark:text-stone-400" aria-live="polite">
				{#if query}
					{filteredGroups.length}
					{filteredGroups.length === 1 ? 'match' : 'matches'} ·
					{filteredPhotoCount}
					{filteredPhotoCount === 1 ? 'photo' : 'photos'}
				{:else}
					{speciesCount} species · {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
				{/if}
				{#if birds.duplicatesRemoved > 0}
					<span> · {birds.duplicatesRemoved} duplicates hidden</span>
				{/if}
			</p>

			<div
				class="flex rounded-md border border-stone-200 bg-white p-0.5 dark:border-stone-800 dark:bg-stone-900"
				role="group"
				aria-label="View"
			>
				<button
					type="button"
					onclick={() => (view = 'grid')}
					aria-pressed={view === 'grid'}
					class="rounded px-2.5 py-1 text-xs font-medium transition-colors {view === 'grid'
						? 'bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900'
						: 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'}"
				>
					Grid
				</button>
				<button
					type="button"
					onclick={() => (view = 'map')}
					aria-pressed={view === 'map'}
					class="rounded px-2.5 py-1 text-xs font-medium transition-colors {view === 'map'
						? 'bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900'
						: 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'}"
				>
					Map
				</button>
			</div>
		</div>
	</div>

	{#if filteredGroups.length}
		<Gallery
			bind:this={gallery}
			items={filteredGroups}
			layout={filteredGroups.length < 3 ? 'grid' : 'justified'}
			showCaptions
			showGrid={view === 'grid'}
			label="bird photo"
		/>

		{#if view === 'map'}
			<div class="mt-1">
				<p class="mb-3 text-xs text-stone-500 dark:text-stone-400">
					Locations are grouped by GPS. Click a marker to see the photos taken there.
				</p>
				<BirdMap photos={matchingPhotos} onSelect={(src) => gallery?.openPhoto(src)} />
			</div>
		{/if}
	{:else}
		<div
			class="rounded-lg border border-dashed border-stone-300 px-6 py-16 text-center dark:border-stone-700"
		>
			<p class="text-sm text-stone-500 dark:text-stone-400">
				No photos match
				<span class="font-medium text-stone-700 dark:text-stone-200">“{query}”</span>.
			</p>
			<button
				type="button"
				onclick={() => (query = '')}
				class="mt-3 cursor-pointer text-sm underline decoration-stone-300 underline-offset-4 transition-colors hover:decoration-stone-900 dark:decoration-stone-700 dark:hover:decoration-stone-300"
			>
				Clear search
			</button>
		</div>
	{/if}
</div>
