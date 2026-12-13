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
	photos?: GalleryItem[];
	video?: string;
	poster?: string;
};
