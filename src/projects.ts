import { getCollection } from 'astro:content';

// Newest first. Projects with the same date follow `order`, then the file name, because the
// collection itself comes in a different order on each build.
export const getProjects = async () =>
	(await getCollection('projects')).sort(
		(a, b) =>
			b.data.date.valueOf() - a.data.date.valueOf() ||
			a.data.order - b.data.order ||
			a.id.localeCompare(b.id),
	);
