<!--
	Taking a quiz (F3) and learning from mistakes (F4).
	Screens: start → questions one at a time → results. From the results the user can repeat only the
	incorrectly answered questions (again and again) or retake the whole quiz. Everything is evaluated in the
	browser; only the last full-quiz score is kept, in this browser's "Recently taken" list.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { api } from '#lib/api.js';
	import AnswerReview from '#lib/components/AnswerReview.svelte';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import QuestionInput from '#lib/components/QuestionInput.svelte';
	import { emptyAnswer, isAnswered, isCorrect, percent, scoreOf, type Answer } from '#lib/quiz.js';
	import { takenQuizzes } from '#lib/storage.js';
	import type { QuestionType } from '#lib/types.js';

	let { data } = $props();
	const quiz = $derived(data.quiz);

	type Mode = 'each' | 'end';
	type Phase = 'start' | 'question' | 'results';

	const HINTS: Record<QuestionType, string> = {
		single: 'Choose one answer.',
		multiple: 'Choose all correct answers.',
		truefalse: 'Is the statement true or false?',
		numeric: 'Enter a number.',
		matching: 'Match each item with one on the right.',
		ordering: 'Put the items in the correct order.'
	};

	let phase = $state<Phase>('start');
	let mode = $state<Mode>('each');

	// ---- The current round -------------------------------------------------------------------
	// Round 1 is always the whole quiz; later rounds are either a retake or a repeat of the mistakes.

	/** Indices into quiz.questions asked in this round. */
	let asked = $state<number[]>([]);
	let isRepeat = $state(false);
	let roundNumber = $state(0);
	let answers = $state<Answer[]>([]);
	/** "Feedback after each question" mode: answers already checked (and locked). */
	let checked = $state<boolean[]>([]);
	let pos = $state(0);
	/** Correct/incorrect per asked question, filled when the round ends. */
	let results = $state<boolean[]>([]);
	/** Mistakes left before this round, to say how many were fixed in a repeat round. */
	let mistakesBefore = $state(0);

	const question = $derived(quiz.questions[asked[pos]]);
	const isLast = $derived(pos === asked.length - 1);
	const wrong = $derived(asked.filter((_, i) => !results[i]));
	const correctCount = $derived(results.filter(Boolean).length);
	const unanswered = $derived(answers.filter((a) => !isAnswered(a)).length);

	function startRound(indices: number[], repeat: boolean) {
		asked = indices;
		isRepeat = repeat;
		answers = indices.map((i) => emptyAnswer(quiz.questions[i]));
		checked = indices.map(() => false);
		results = [];
		pos = 0;
		roundNumber++;
		phase = 'question';
		focusHeading();
		// Count a start of the whole quiz for "most popular". Fire and forget: it must never block the user.
		if (!repeat) void api(`/api/quizzes/${quiz.id}/start`, { method: 'POST' });
	}

	const startWhole = () => {
		mistakesBefore = 0;
		startRound(
			quiz.questions.map((_, i) => i),
			false
		);
	};

	const repeatMistakes = () => {
		mistakesBefore = wrong.length;
		startRound(wrong, true);
	};

	function finishRound() {
		results = asked.map((qi, i) => isCorrect(quiz.questions[qi], answers[i]));
		phase = 'results';
		// Only a whole-quiz attempt updates the saved score; repeat rounds don't.
		if (!isRepeat) {
			takenQuizzes.save({ id: quiz.id, title: quiz.title, date: new Date().toISOString(), score: scoreOf(results) });
		}
		focusHeading();
	}

	// ---- Navigation between questions -------------------------------------------------------

	let feedbackError = $state('');
	let confirmFinish = $state(false);

	function go(to: number) {
		feedbackError = '';
		pos = to;
		focusHeading();
	}

	async function check() {
		if (!isAnswered(answers[pos])) {
			feedbackError = question.type === 'numeric' ? 'Enter a number first.' : 'Answer the question first.';
			return;
		}
		feedbackError = '';
		checked[pos] = true;
		await tick();
		document.getElementById('feedback')?.focus();
	}

	function next() {
		if (!isLast) return go(pos + 1);
		if (mode === 'end' && unanswered > 0) confirmFinish = true;
		else finishRound();
	}

	// Move focus to the new screen's heading so screen readers announce it, and start at the top.
	let headingEl = $state<HTMLElement>();
	async function focusHeading() {
		await tick();
		window.scrollTo(0, 0);
		headingEl?.focus();
	}

	// Warn before leaving in the middle of a round: the answers exist only on this page.
	const inProgress = $derived(phase === 'question' && answers.some((a, i) => checked[i] || isAnswered(a)));
	beforeNavigate((nav) => {
		if (!inProgress) return;
		if (nav.type === 'leave') nav.cancel();
		else if (!confirm('Leave the quiz? Your answers will be lost.')) nav.cancel();
	});

	const n = $derived(quiz.questionCount);
	const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
</script>

<svelte:head>
	<title>{phase === 'results' ? 'Results' : `Question ${pos + 1}`} · {quiz.title} · QuizLab</title>
</svelte:head>

<Breadcrumbs
	items={[
		quiz.visibility === 'public' ? { label: 'Catalogue', href: '/quizzes' } : { label: 'Home', href: '/' },
		{ label: quiz.title, href: `/q/${quiz.id}` },
		{ label: phase === 'results' ? 'Results' : 'Take quiz' }
	]}
/>

{#if phase === 'start'}
	<h1 tabindex="-1" bind:this={headingEl}>{quiz.title}</h1>
	{#if quiz.description}<p class="description">{quiz.description}</p>{/if}
	<p><strong>{plural(n, 'question')}</strong> · No account needed. Your answers stay in this browser.</p>

	<fieldset>
		<legend><strong>When do you want to see the correct answers?</strong></legend>
		<ul class="choice-list">
			<li>
				<label class="choice" class:selected={mode === 'each'}>
					<input type="radio" name="mode" value="each" bind:group={mode} />
					<span>
						After each question
						<small class="muted block">Check every answer right away and read the explanation.</small>
					</span>
				</label>
			</li>
			<li>
				<label class="choice" class:selected={mode === 'end'}>
					<input type="radio" name="mode" value="end" bind:group={mode} />
					<span>
						At the end
						<small class="muted block">Answer everything first, then see your score and all explanations.</small>
					</span>
				</label>
			</li>
		</ul>
	</fieldset>

	<button type="button" class="full-width" onclick={startWhole}>Start quiz</button>
{:else if phase === 'question'}
	<div class="progress-row">
		<span>
			{#if isRepeat}<span class="chip chip-selected">Repeating mistakes</span>{/if}
			Question {pos + 1} of {asked.length}
		</span>
	</div>
	<progress value={pos + 1} max={asked.length} aria-label="Question {pos + 1} of {asked.length}"></progress>

	<h1 class="question-text" tabindex="-1" bind:this={headingEl}>
		<span class="visually-hidden">Question {pos + 1}: </span>{question.text}
	</h1>
	<p class="muted type-hint">{HINTS[question.type]}</p>

	{#key `${roundNumber}-${pos}`}
		{#if mode === 'each' && checked[pos]}
			<AnswerReview {question} answer={answers[pos]} id="feedback" />
		{:else}
			<QuestionInput {question} bind:answer={answers[pos]} />
		{/if}
	{/key}

	{#if feedbackError}<p class="form-error" role="alert">{feedbackError}</p>{/if}

	<div class="nav">
		{#if pos > 0}
			<button type="button" class="secondary outline" onclick={() => go(pos - 1)}>← Back</button>
		{/if}
		{#if mode === 'each' && !checked[pos]}
			<button type="button" onclick={check}>Check answer</button>
		{:else}
			<button type="button" onclick={next}>{isLast ? 'See results' : 'Next question →'}</button>
		{/if}
	</div>

	{#if mode === 'end' && isLast && unanswered > 0}
		<p class="muted center">{plural(unanswered, 'question')} not answered yet.</p>
	{/if}
{:else}
	<h1 tabindex="-1" bind:this={headingEl}>{isRepeat ? 'Repeat round results' : 'Your results'}</h1>

	<div class="score-card">
		<p class="score">
			<span class="big">{correctCount} / {asked.length}</span>
			<span>correct · {percent(scoreOf(results))}</span>
		</p>
		{#if isRepeat}
			<p>
				{#if wrong.length === 0}
					<strong>All mistakes fixed!</strong> You've now answered every question of the quiz correctly.
				{:else}
					You fixed {correctCount} of {plural(mistakesBefore, 'mistake')}. {plural(wrong.length, 'question')} still to
					go.
				{/if}
			</p>
		{:else if wrong.length === 0}
			<p><strong>Perfect score!</strong> Every answer was correct.</p>
		{:else}
			<p>Repeat the {plural(wrong.length, 'incorrect question')} until you get them all right.</p>
		{/if}
	</div>

	{#snippet actions()}
		<div class="actions">
			{#if wrong.length}
				<button type="button" onclick={repeatMistakes}>
					Repeat {plural(wrong.length, 'incorrect question')}
				</button>
			{/if}
			<button type="button" class={wrong.length ? 'secondary outline' : ''} onclick={startWhole}>
				Retake whole quiz
			</button>
			<a href="/q/{quiz.id}" role="button" class="secondary outline">Back to quiz</a>
		</div>
	{/snippet}

	{@render actions()}

	<h2>Your answers</h2>
	<ol class="overview">
		{#each asked as qi, i (qi)}
			{@const q = quiz.questions[qi]}
			<li>
				<h3>{q.text}</h3>
				<AnswerReview question={q} answer={answers[i]} />
			</li>
		{/each}
	</ol>

	{@render actions()}
{/if}

<ConfirmDialog
	bind:open={confirmFinish}
	title="Finish the quiz?"
	message="{plural(unanswered, 'question')} not answered. Unanswered questions count as incorrect."
	confirmLabel="Finish anyway"
	onconfirm={finishRound}
/>

<style>
	h1 {
		overflow-wrap: anywhere;
	}

	.description {
		white-space: pre-line;
		overflow-wrap: anywhere;
	}

	fieldset {
		margin-top: 1.5rem;
	}

	legend {
		margin-bottom: 0.5rem;
	}

	.block {
		display: block;
	}

	.progress-row {
		display: flex;
		justify-content: space-between;
		font-size: 0.9rem;
		color: var(--pico-muted-color);
	}

	.progress-row .chip {
		margin-right: 0.4rem;
		color: var(--pico-color);
	}

	progress {
		margin-bottom: 1.25rem;
	}

	.question-text {
		font-size: 1.35rem;
		margin-bottom: 0.25rem;
		white-space: pre-line;
	}

	.type-hint {
		margin-bottom: 1rem;
		font-size: 0.9rem;
	}

	.nav {
		display: flex;
		gap: 0.75rem;
		margin-top: 0.5rem;
	}

	.nav button {
		flex: 1;
		margin: 0;
	}

	.form-error {
		color: var(--ql-danger);
		font-weight: 600;
	}

	.center {
		text-align: center;
		margin-top: 0.75rem;
	}

	.score-card {
		padding: 1rem 1.25rem;
		margin-bottom: 1rem;
		border-radius: var(--pico-border-radius);
		background: var(--ql-surface);
	}

	.score-card > :last-child {
		margin-bottom: 0;
	}

	.score {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.75rem;
	}

	.big {
		font-size: 2.25rem;
		font-weight: 800;
		line-height: 1.2;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 1.5rem;
	}

	.actions > * {
		flex: 1 1 13rem;
		margin: 0;
	}

	h2 {
		font-size: 1.25rem;
	}

	.overview {
		padding-left: 1.25rem;
	}

	.overview h3 {
		font-size: 1.05rem;
		margin-bottom: 0.5rem;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
</style>
