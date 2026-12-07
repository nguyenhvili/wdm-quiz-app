import { error } from '@sveltejs/kit';
import { normalizeQuizCode } from '#lib/quizCode.js';
import { getDb, getQuiz } from '#lib/server/quizzes.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const id = normalizeQuizCode(params.id);
	const found = id && (await getQuiz(getDb(), id));
	if (!found) error(404, 'Quiz not found');
	// Answers are evaluated in the browser (F3), so the page needs the full questions.
	return { quiz: found.quiz };
};
