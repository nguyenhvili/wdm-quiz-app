import { readCatalogueQuery } from '#lib/catalogue.js';
import { getDb, listQuizzes, popularTags } from '#lib/server/quizzes.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const query = readCatalogueQuery(url.searchParams);
	const db = getDb();
	const [result, tags] = await Promise.all([listQuizzes(db, query), popularTags(db, 20)]);
	return { query: { ...query, page: result.page }, ...result, popularTags: tags.map((t) => t.tag) };
};
