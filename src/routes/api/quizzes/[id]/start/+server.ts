import { normalizeQuizCode } from '#lib/quizCode.js';
import { fail } from '#lib/server/http.js';
import { countStart, getDb } from '#lib/server/quizzes.js';
import type { RequestHandler } from './$types';

/** Counts one start of the quiz (for "most popular" in the catalogue). Nothing about the user is stored. */
export const POST: RequestHandler = async ({ params }) => {
	const id = normalizeQuizCode(params.id);
	if (!id || !(await countStart(getDb(), id))) return fail(404, 'Quiz not found');
	return new Response(null, { status: 204 });
};
