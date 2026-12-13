<script lang="ts">
	import { onMount } from 'svelte';
	import 'leaflet/dist/leaflet.css';
	import 'leaflet.markercluster/dist/MarkerCluster.css';
	import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
	import type { LayerGroup, Map as LeafletMap, TileLayer } from 'leaflet';
	import type * as Leaflet from 'leaflet';
	import type { GalleryItem } from '$lib/types';

	let {
		photos,
		onSelect
	}: {
		photos: GalleryItem[];
		onSelect: (src: string) => void;
	} = $props();

	const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
	const ATTRIBUTION =
		'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

	let container: HTMLDivElement;
	let map: LeafletMap | undefined;
	let markers: LayerGroup | undefined;
	let tiles: TileLayer | undefined;
	let L: typeof Leaflet | undefined;
	let ready = $state(false);

	onMount(() => {
		let disposed = false;
		let cleanup = () => {};

		(async () => {
			const module = await import('leaflet');
			await import('leaflet.markercluster');
			if (disposed) return;

			L = module.default as typeof Leaflet;
			map = L.map(container, {
				center: [20, 0],
				zoom: 2,
				worldCopyJump: true,
				scrollWheelZoom: true
			});
			map.attributionControl.setPrefix(false);

			tiles = L.tileLayer(TILES, {
				attribution: ATTRIBUTION,
				maxZoom: 19,
				detectRetina: true
			}).addTo(map);

			markers = L.markerClusterGroup({
				showCoverageOnHover: false,
				maxClusterRadius: 55,
				spiderfyOnMaxZoom: true,
				iconCreateFunction: (cluster) => {
					const count = cluster.getChildCount();
					const size = count < 10 ? 36 : count < 100 ? 42 : 48;
					return L!.divIcon({
						html: `<span>${count}</span>`,
						className: 'bird-cluster',
						iconSize: L!.point(size, size)
					});
				}
			}).addTo(map);
			ready = true;

			cleanup = () => {
				map?.remove();
				map = undefined;
				markers = undefined;
				tiles = undefined;
				ready = false;
			};
		})();

		return () => {
			disposed = true;
			cleanup();
		};
	});

	$effect(() => {
		photos;
		if (ready) renderMarkers();
	});

	function renderMarkers() {
		if (!L || !map || !markers) return;

		markers.clearLayers();
		const locations = new Map<string, { lat: number; lon: number; photos: GalleryItem[] }>();

		for (const photo of photos) {
			if (typeof photo.latitude !== 'number' || typeof photo.longitude !== 'number') continue;
			const key = `${photo.latitude.toFixed(4)},${photo.longitude.toFixed(4)}`;
			let location = locations.get(key);
			if (!location) {
				location = { lat: photo.latitude, lon: photo.longitude, photos: [] };
				locations.set(key, location);
			}
			location.photos.push(photo);
		}

		const bounds = L.latLngBounds([]);
		for (const location of locations.values()) {
			const marker = L.marker([location.lat, location.lon], {
				icon: L.divIcon({
					className: 'bird-pin',
					html: '<span></span>',
					iconSize: [18, 18],
					iconAnchor: [9, 9]
				})
			});
			marker.bindPopup(() => popupFor(location), { maxWidth: 300, minWidth: 240 });
			markers.addLayer(marker);
			bounds.extend([location.lat, location.lon]);
		}

		if (bounds.isValid()) map.fitBounds(bounds.pad(0.15), { maxZoom: 9 });
		else map.setView([20, 0], 2);
	}

	function popupFor(location: { lat: number; lon: number; photos: GalleryItem[] }) {
		const root = document.createElement('div');
		root.className = 'w-64 max-w-full text-left';

		const heading = document.createElement('p');
		heading.className = 'mb-2 text-xs font-medium text-stone-500 dark:text-stone-400';
		const label =
			location.photos[0]?.subtitle || `${location.lat.toFixed(2)}, ${location.lon.toFixed(2)}`;
		heading.textContent = `${label} · ${location.photos.length} ${location.photos.length === 1 ? 'photo' : 'photos'}`;
		root.appendChild(heading);

		const list = document.createElement('div');
		list.className = 'max-h-64 space-y-1 overflow-y-auto pr-1';

		for (const photo of location.photos) {
			const src = photo.src;
			if (!src) continue;

			const button = document.createElement('button');
			button.type = 'button';
			button.className =
				'flex w-full items-center gap-2 rounded p-1 text-left transition-colors hover:bg-stone-100 dark:hover:bg-stone-800';
			button.setAttribute('aria-label', `Open ${photo.title ?? 'photo'}`);

			const image = document.createElement('img');
			image.src = photo.thumb ?? src;
			image.alt = '';
			image.width = 48;
			image.height = 48;
			image.loading = 'lazy';
			image.className = 'h-12 w-12 shrink-0 rounded object-cover';

			const text = document.createElement('span');
			text.className = 'min-w-0';

			const title = document.createElement('span');
			title.className = 'block truncate text-sm font-medium';
			title.textContent = photo.title ?? 'Photo';

			const meta = document.createElement('span');
			meta.className = 'block truncate text-xs text-stone-500 dark:text-stone-400';
			meta.textContent = photo.meta ?? '';

			text.append(title, meta);
			button.append(image, text);
			button.addEventListener('click', () => {
				map?.closePopup();
				onSelect(src);
			});
			list.appendChild(button);
		}

		root.appendChild(list);
		return root;
	}
</script>

<div
	bind:this={container}
	class="relative z-0 h-[60vh] min-h-[420px] w-full overflow-hidden rounded-lg border border-stone-200 bg-stone-100 dark:border-stone-800 dark:bg-stone-900"
	role="region"
	aria-label="Map of bird photo locations"
></div>
