export type ProjectLink = {
	label: string;
	href: string;
	external?: boolean;
};

export type Project = {
	title: string;
	description: string;
	href?: string;
	external?: boolean;
	links?: ProjectLink[];
};

export const projects: Project[] = [
	{
		title: 'Uplift Pruner',
		description:
			'Remove chairlift and shuttle segments from mountain bike rides so the stats reflect the actual ride.',
		href: 'https://uplift-pruner.rbritton.dev',
		external: true
	},
	{
		title: 'Goodnight Mouse',
		description:
			'Label every button and link with a short key sequence, so the mouse can stay where it is.',
		href: 'https://github.com/rpbritton/goodnight-mouse',
		external: true
	},
	{
		title: 'Birding',
		description: 'Photos of birds I have seen, with the species, place, and time noted.',
		href: 'https://birding.rbritton.dev',
		external: true
	},
	{
		title: 'CKL Keyboard Layout',
		description:
			'A keyboard layout built from Colemak Mod-DH, the Wide Angle Mod, and Extend layers.',
		href: 'https://github.com/rpbritton/ckl-keyboard-layout',
		external: true
	},
	{
		title: 'Custom Keyboards',
		description: 'Handwired mechanical keyboards I have designed and built.',
		links: [
			{ label: 'Split keyboard', href: '/projects/split-keyboard/' },
			{ label: 'Wooden keyboard', href: '/projects/wooden-keyboard/' }
		]
	}
];
