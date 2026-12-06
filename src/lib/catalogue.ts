// Catalogue URLs (F6): /quizzes?q=…&tags=a,b&length=short&sort=popular&page=2
import { catalogueQuerySchema, type CatalogueQuery } from './schema';

export const SORT_LABELS: Record<CatalogueQuery['sort'], string> = {
	newest: 'Newest',
	popular: 'Most popular',
	questions: 'Shortest first',
	title: 'Title (A–Z)'
};

export const LENGTH_LABELS: Record<NonNullable<CatalogueQuery['length']>, string> = {
	short: 'Short (up to 10)',
	medium: 'Medium (11–25)',
	long: 'Long (over 25)'
};

/** Reads the filters. Tags may come comma-separated (`tags=a,b`) or repeated (`tags=a&tags=b`, from the form). */
export function readCatalogueQuery(params: URLSearchParams): CatalogueQuery {
	const get = (key: string) => params.get(key) || undefined;
	return catalogueQuerySchema.parse({
		q: get('q'),
		tags: params.getAll('tags').join(','),
		length: get('length'),
		sort: get('sort'),
		page: get('page')
	});
}

/** The catalogue URL for these filters, leaving out defaults so links stay short. */
export function catalogueHref(query: CatalogueQuery): string {
	const p = new URLSearchParams();
	if (query.q) p.set('q', query.q);
	if (query.tags.length) p.set('tags', query.tags.join(','));
	if (query.length) p.set('length', query.length);
	if (query.sort !== 'newest') p.set('sort', query.sort);
	if (query.page > 1) p.set('page', String(query.page));
	const search = p.toString();
	return search ? `/quizzes?${search}` : '/quizzes';
}
