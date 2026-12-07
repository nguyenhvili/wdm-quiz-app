import { json } from '@sveltejs/kit';
import { readCatalogueQuery } from '#lib/catalogue.js';
import { quizInputSchema } from '#lib/schema.js';
import { readBody } from '#lib/server/http.js';
import { createQuiz, getDb, listQuizzes } from '#lib/server/quizzes.js';
import type { RequestHandler } from './$types';

/** Public catalogue (F6): ?q=&tags=a,b&length=short|medium|long&sort=newest|popular|questions|title&page= */
export const GET: RequestHandler = async ({ url }) => {
	return json(await listQuizzes(getDb(), readCatalogueQuery(url.searchParams)));
};

export const POST: RequestHandler = async ({ request }) => {
	const body = await readBody(request, quizInputSchema);
	if ('response' in body) return body.response;
	const created = await createQuiz(getDb(), body.data);
	return json(created, { status: 201 });
};
