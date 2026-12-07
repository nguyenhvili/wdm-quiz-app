// Client-side quiz taking: the user's answers and their evaluation (F3, F4).
// Results are evaluated only in the browser and never sent to the server.
import { parseNumber } from './editor';
import type { Question } from './types';

/** What the user answered. One variant per question type; `null`/empty = not answered yet. */
export type Answer =
	| { type: 'single'; optionId: string | null }
	| { type: 'multiple'; optionIds: string[] }
	| { type: 'truefalse'; value: boolean | null }
	| { type: 'numeric'; text: string }
	/** `choices[i]` = the right-hand item chosen for `pairs[i].left`; `rights` = the right column as shown. */
	| { type: 'matching'; choices: (string | null)[]; rights: string[] }
	/** The items in the order the user arranged them; `touched` = the user moved at least one item. */
	| { type: 'ordering'; order: string[]; touched: boolean };

/** Fisher–Yates shuffle into a new array. */
export function shuffle<T>(items: readonly T[]): T[] {
	const a = [...items];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

/** Shuffles, but never returns the original order (so an ordering question isn't solved from the start). */
function shuffleDifferent(items: readonly string[]): string[] {
	if (items.length < 2) return [...items];
	for (;;) {
		const s = shuffle(items);
		if (s.some((item, i) => item !== items[i])) return s;
	}
}

/** A fresh, empty answer. Matching and ordering are shuffled here, once per attempt. */
export function emptyAnswer(q: Question): Answer {
	switch (q.type) {
		case 'single':
			return { type: 'single', optionId: null };
		case 'multiple':
			return { type: 'multiple', optionIds: [] };
		case 'truefalse':
			return { type: 'truefalse', value: null };
		case 'numeric':
			return { type: 'numeric', text: '' };
		case 'matching':
			return { type: 'matching', choices: q.pairs.map(() => null), rights: shuffle(q.pairs.map((p) => p.right)) };
		case 'ordering':
			return { type: 'ordering', order: shuffleDifferent(q.items), touched: false };
	}
}

/** Whether the user gave an answer that can be evaluated. */
export function isAnswered(a: Answer): boolean {
	switch (a.type) {
		case 'single':
			return a.optionId !== null;
		case 'multiple':
			return a.optionIds.length > 0;
		case 'truefalse':
			return a.value !== null;
		case 'numeric':
			return parseNumber(a.text) !== null;
		case 'matching':
			return a.choices.every((c) => c !== null);
		case 'ordering':
			// Any arrangement is a valid answer, even the shuffled one the user left as it was.
			return true;
	}
}

/** Whether the answer is correct. Unanswered questions are incorrect. */
export function isCorrect(q: Question, a: Answer): boolean {
	if (!isAnswered(a)) return false;
	switch (a.type) {
		case 'single':
			return q.type === 'single' && q.options.find((o) => o.id === a.optionId)?.correct === true;
		case 'multiple': {
			if (q.type !== 'multiple') return false;
			const chosen = new Set(a.optionIds);
			return q.options.every((o) => o.correct === chosen.has(o.id));
		}
		case 'truefalse':
			return q.type === 'truefalse' && a.value === q.correct;
		case 'numeric': {
			const n = parseNumber(a.text);
			// A tiny epsilon so float noise at the edges of the range (e.g. 9.71 vs 9.709999…) still counts.
			return q.type === 'numeric' && n !== null && Math.abs(n - q.value) <= (q.tolerance ?? 0) + 1e-9;
		}
		case 'matching':
			return q.type === 'matching' && q.pairs.every((p, i) => a.choices[i] === p.right);
		case 'ordering':
			return q.type === 'ordering' && q.items.every((item, i) => a.order[i] === item);
	}
}

/** "9.81 ± 0.1" or "42" */
export function numericAnswerText(q: Extract<Question, { type: 'numeric' }>): string {
	return q.tolerance ? `${q.value} ± ${q.tolerance}` : String(q.value);
}

/** Score as a fraction 0–1. */
export const scoreOf = (results: boolean[]) => (results.length ? results.filter(Boolean).length / results.length : 0);

export const percent = (fraction: number) => `${Math.round(fraction * 100)} %`;
