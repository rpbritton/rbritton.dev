export type GalleryItem = {
	src?: string;
	srcset?: string;
	width: number;
	height: number;
	caption?: string;
	title?: string;
	subtitle?: string;
	meta?: string;
	mapUrl?: string;
	thumb?: string;
	latitude?: number | null;
	longitude?: number | null;
	photos?: GalleryItem[];
	video?: string;
	poster?: string;
};
