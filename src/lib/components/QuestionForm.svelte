<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { LIMITS } from '#lib/limits.js';
	import ConfirmDialog from './ConfirmDialog.svelte';
	import {
		changeType,
		newItem,
		newOption,
		newPair,
		parseNumber,
		QUESTION_TYPES,
		TYPE_HINTS,
		TYPE_LABELS,
		typeChangeLoss,
		validateQuestion,
		type DraftQuestion
	} from '#lib/editor.js';
	import type { QuestionType } from '#lib/types.js';

	let { draft = $bindable(), onsave }: { draft: DraftQuestion; onsave: () => void } = $props();

	// ---- Question type
	// Switching is immediate, unless it would leave out something already typed: then it asks first.
	let pendingType = $state<QuestionType | null>(null);
	let pendingLoss = $state('');
	let confirmType = $state(false);

	function requestType(type: QuestionType, input: HTMLInputElement) {
		const loss = typeChangeLoss(draft, type);
		if (!loss) {
			changeType(draft, type);
			return;
		}
		// Keep the current type selected until the change is confirmed.
		input.checked = false;
		const current = document.getElementById(`type-${draft.type}`) as HTMLInputElement | null;
		if (current) current.checked = true;
		pendingType = type;
		pendingLoss = loss;
		confirmType = true;
	}

	function applyPendingType() {
		if (pendingType) changeType(draft, pendingType);
		pendingType = null;
	}

	// Cancelled (Cancel or Escape): put focus back on the type that stays selected.
	$effect(() => {
		if (!confirmType && pendingType) {
			pendingType = null;
			tick().then(() => document.getElementById(`type-${draft.type}`)?.focus());
		}
	});

	// Validation errors update live once shown, so fixed problems disappear from the list.
	let validated = $state(false);
	const errors = $derived(validated ? validateQuestion(draft) : []);
	let errorBox = $state<HTMLElement>();

	const focusLater = async (id: string) => {
		await tick();
		document.getElementById(id)?.focus();
	};

	/** Moves a row up or down and keeps focus on its arrow (or the other arrow at the ends of the list). */
	async function moveRow<T extends { id: string }>(list: T[], i: number, by: -1 | 1, prefix: string) {
		[list[i], list[i + by]] = [list[i + by], list[i]];
		await tick();
		const id = list[i + by].id;
		const button = document.getElementById(`${prefix}-${by < 0 ? 'up' : 'down'}-${id}`) as HTMLButtonElement | null;
		(button && !button.disabled ? button : document.getElementById(`${prefix}-${by < 0 ? 'down' : 'up'}-${id}`))?.focus();
	}

	// ---- Single / multiple choice
	function addAnswer() {
		const option = newOption();
		draft.options.push(option);
		focusLater(`answer-${option.id}`);
	}
	/** Single choice: marking an answer unmarks the others. Multiple choice: any number can be correct. */
	function toggleCorrect(i: number) {
		const option = draft.options[i];
		if (draft.type === 'single' && !option.correct) draft.options.forEach((o, j) => (o.correct = j === i));
		else option.correct = !option.correct;
	}

	// ---- Matching
	function addPair() {
		const pair = newPair();
		draft.pairs.push(pair);
		focusLater(`left-${pair.id}`);
	}

	// ---- Ordering
	function addItem() {
		const item = newItem();
		draft.items.push(item);
		focusLater(`item-${item.id}`);
	}
	const moveItem = (i: number, by: -1 | 1) => moveRow(draft.items, i, by, 'item');

	async function save() {
		validated = true;
		if (errors.length) {
			await tick();
			errorBox?.focus();
			return;
		}
		onsave();
	}

	// Numeric: the accepted range, e.g. [9.71, 9.91], once both numbers are valid.
	const range = $derived.by(() => {
		const value = parseNumber(draft.value);
		const tolerance = parseNumber(draft.tolerance);
		if (value === null || !tolerance) return null;
		const round = (n: number) => Number(n.toPrecision(12)); // hide float noise like 9.709999999
		return [round(value - Math.abs(tolerance)), round(value + Math.abs(tolerance))];
	});

	const hasIncorrectExplanation = $derived(draft.type !== 'single' && draft.type !== 'multiple');
	const incorrectLabel = $derived(
		draft.type === 'truefalse' ? 'Why is the other answer wrong?' : 'Explain a common mistake'
	);
	const hasCorrect = $derived(draft.options.some((o) => o.correct));

	// Optional "why is it wrong" boxes stay folded until asked for; ones that already have text start open.
	// Keys: option ids, and `incorrect` for the shared explanation of the other question types.
	let openWhy = $state<Record<string, boolean>>(
		untrack(() => ({
			incorrect: !!draft.incorrectExplanation.trim(),
			...Object.fromEntries(draft.options.map((o) => [o.id, !!o.explanation.trim()]))
		}))
	);

	function reveal(key: string, focusId: string) {
		openWhy[key] = true;
		focusLater(focusId);
	}
</script>

<fieldset class="type-switch">
	<legend>Question type</legend>
	<div class="type-options">
		{#each QUESTION_TYPES as type (type)}
			<label class="type-option" class:selected={draft.type === type}>
				<input
					type="radio"
					id="type-{type}"
					name="question-type"
					value={type}
					checked={draft.type === type}
					aria-describedby={draft.type === type ? 'type-hint' : undefined}
					onchange={(e) => requestType(type, e.currentTarget)}
				/>
				{TYPE_LABELS[type]}
			</label>
		{/each}
	</div>
	<p id="type-hint" class="type-hint">{TYPE_HINTS[draft.type]}</p>
</fieldset>

<label>
	{draft.type === 'truefalse' ? 'Statement' : 'Question'}
	<textarea
		bind:value={draft.text}
		rows="3"
		maxlength={LIMITS.text}
		required
		placeholder={draft.type === 'truefalse' ? 'e.g. The Earth orbits the Sun.' : ''}
	></textarea>
</label>

{#if draft.type === 'truefalse'}
	<fieldset>
		<legend>The statement is</legend>
		<label><input type="radio" name="tf-correct" value={true} bind:group={draft.correct} /> True</label>
		<label><input type="radio" name="tf-correct" value={false} bind:group={draft.correct} /> False</label>
	</fieldset>
{:else if draft.type === 'numeric'}
	<div class="grid-2">
		<label>
			Correct answer
			<input type="text" inputmode="decimal" bind:value={draft.value} placeholder="e.g. 42" autocomplete="off" />
		</label>
		<label>
			Allowed tolerance (optional)
			<input type="text" inputmode="decimal" bind:value={draft.tolerance} placeholder="e.g. 0.5" autocomplete="off" />
		</label>
	</div>
	<p class="hint">
		{#if range}
			Answers from {range[0]} to {range[1]} count as correct.
		{:else}
			Without a tolerance, only the exact number counts as correct.
		{/if}
	</p>
{:else if draft.type === 'matching'}
	<fieldset class="rows">
		<legend>
			<span>Pairs</span>
			<small>The right column is shuffled for people taking the quiz</small>
		</legend>
		{#each draft.pairs as pair, i (pair.id)}
			<div class="row pair">
				<span class="num" aria-hidden="true">{i + 1}.</span>
				<label for="left-{pair.id}" class="visually-hidden">Pair {i + 1}, left item</label>
				<input id="left-{pair.id}" type="text" bind:value={pair.left} maxlength={LIMITS.text} placeholder="Left item" />
				<span class="arrow" aria-hidden="true">↔</span>
				<label for="right-{pair.id}" class="visually-hidden">Pair {i + 1}, matching right item</label>
				<input id="right-{pair.id}" type="text" bind:value={pair.right} maxlength={LIMITS.text} placeholder="Matches" />
				<button
					type="button"
					class="remove secondary outline"
					aria-label="Remove pair {i + 1}"
					onclick={() => draft.pairs.splice(i, 1)}>×</button
				>
			</div>
		{/each}
		{#if draft.pairs.length < LIMITS.pairs}
			<button type="button" class="outline full-width" onclick={addPair}>+ Add pair</button>
		{/if}
	</fieldset>
{:else if draft.type === 'ordering'}
	<fieldset class="rows">
		<legend>
			<span>Items in the correct order</span>
			<small>They are shuffled for people taking the quiz</small>
		</legend>
		<ol class="items">
			{#each draft.items as item, i (item.id)}
				<li class="row">
					<span class="num" aria-hidden="true">{i + 1}.</span>
					<label for="item-{item.id}" class="visually-hidden">Item {i + 1}</label>
					<input id="item-{item.id}" type="text" bind:value={item.text} maxlength={LIMITS.text} placeholder="Item {i + 1}" />
					<button
						type="button"
						id="item-up-{item.id}"
						class="move secondary outline"
						aria-label="Move item {i + 1} up"
						disabled={i === 0}
						onclick={() => moveItem(i, -1)}>↑</button
					>
					<button
						type="button"
						id="item-down-{item.id}"
						class="move secondary outline"
						aria-label="Move item {i + 1} down"
						disabled={i === draft.items.length - 1}
						onclick={() => moveItem(i, 1)}>↓</button
					>
					<button
						type="button"
						class="remove secondary outline"
						aria-label="Remove item {i + 1}"
						onclick={() => draft.items.splice(i, 1)}>×</button
					>
				</li>
			{/each}
		</ol>
		{#if draft.items.length < LIMITS.items}
			<button type="button" class="outline full-width" onclick={addItem}>+ Add item</button>
		{/if}
	</fieldset>
{:else}
	<fieldset class="answers" aria-describedby="answers-hint">
		<legend>Answers</legend>
		<p id="answers-hint" class="answers-hint">
			{draft.type === 'single'
				? 'Add the correct answer and some wrong options, then mark the correct one.'
				: 'Add one or more correct answers and some wrong options, then mark every correct one.'}
		</p>
		{#each draft.options as option, i (option.id)}
			{@const empty = validated && !option.text.trim()}
			<div class="answer" class:correct={option.correct}>
				<label for="answer-{option.id}" class="visually-hidden">Answer {i + 1}</label>
				<input
					id="answer-{option.id}"
					class="answer-text"
					type="text"
					bind:value={option.text}
					maxlength={LIMITS.text}
					placeholder="Type an option…"
					aria-invalid={empty ? 'true' : undefined}
					aria-describedby={empty ? `answer-error-${option.id}` : undefined}
				/>
				{#if empty}
					<small id="answer-error-{option.id}" class="field-error">Type an option or remove this answer.</small>
				{/if}
				<div class="answer-tools">
					<button
						type="button"
						class="correct-toggle"
						aria-pressed={option.correct}
						onclick={() => toggleCorrect(i)}
					>
						{#if option.correct}<span class="check" aria-hidden="true">✓</span>Correct{:else}Mark as correct{/if}<span
							class="visually-hidden"> (answer {i + 1})</span
						>
					</button>
					<span class="spacer"></span>
					<button
						type="button"
						id="answer-up-{option.id}"
						class="move secondary outline"
						aria-label="Move answer {i + 1} up"
						disabled={i === 0}
						onclick={() => moveRow(draft.options, i, -1, 'answer')}>↑</button
					>
					<button
						type="button"
						id="answer-down-{option.id}"
						class="move secondary outline"
						aria-label="Move answer {i + 1} down"
						disabled={i === draft.options.length - 1}
						onclick={() => moveRow(draft.options, i, 1, 'answer')}>↓</button
					>
					<button
						type="button"
						class="remove secondary outline"
						aria-label="Remove answer {i + 1}"
						onclick={() => draft.options.splice(i, 1)}>×</button
					>
				</div>
			</div>
			<!-- "Why is it wrong?" only makes sense once the correct answer is marked, and stays folded until asked for. -->
			{#if !option.correct && hasCorrect}
				<div class="why">
					{#if openWhy[option.id]}
						<label for="why-{option.id}">Why is answer {i + 1} wrong? <span class="muted">(optional)</span></label>
						<textarea id="why-{option.id}" bind:value={option.explanation} rows="2" maxlength={LIMITS.explanation}
						></textarea>
					{:else}
						<button
							type="button"
							class="link-button add-why"
							onclick={() => reveal(option.id, `why-${option.id}`)}
						>
							+ Why is this wrong?<span class="visually-hidden"> (answer {i + 1})</span>
						</button>
					{/if}
				</div>
			{/if}
		{/each}
		{#if draft.options.length < LIMITS.options}
			<button type="button" class="outline full-width" onclick={addAnswer}>+ Add answer</button>
		{/if}
	</fieldset>
{/if}

<div class="explanation">
	<label for="explanation">Explanation <span class="muted">(optional)</span></label>
	<textarea
		id="explanation"
		bind:value={draft.explanation}
		rows="3"
		maxlength={LIMITS.explanation}
		aria-describedby="explanation-hint"
		placeholder={draft.type === 'multiple' ? 'Why are these the right answers?' : 'Why is this the right answer?'}
	></textarea>
	<small id="explanation-hint" class="hint">People see it after answering – it's how they learn from mistakes.</small>
</div>

{#if hasIncorrectExplanation}
	<div class="explanation">
		{#if openWhy.incorrect}
			<label for="incorrect-why">
				{incorrectLabel} <span class="muted">(optional)</span>
			</label>
			<textarea id="incorrect-why" bind:value={draft.incorrectExplanation} rows="2" maxlength={LIMITS.explanation}
			></textarea>
		{:else}
			<button
				type="button"
				class="link-button"
				onclick={() => reveal('incorrect', 'incorrect-why')}>+ {incorrectLabel}</button
			>
		{/if}
	</div>
{/if}

{#if errors.length}
	<div class="error-summary" role="alert" tabindex="-1" bind:this={errorBox}>
		<p>Before saving the question, fix:</p>
		<ul>
			{#each errors as error (error)}<li>{error}</li>{/each}
		</ul>
	</div>
{/if}

<button type="button" class="full-width" onclick={save}>Save question</button>

<ConfirmDialog
	bind:open={confirmType}
	title="Change to {pendingType ? TYPE_LABELS[pendingType] : ''}?"
	message={pendingLoss}
	confirmLabel="Change type"
	onconfirm={applyPendingType}
/>

<style>
	/* Question type: a visible group of radio buttons, 2 columns on phones, 3 on wider screens. */
	.type-options {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.5rem;
	}

	@media (min-width: 576px) {
		.type-options {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	label.type-option {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
		min-height: 2.75rem;
		margin: 0;
		padding: 0.4rem 0.7rem;
		border: 1px solid var(--pico-form-element-border-color);
		border-radius: var(--pico-border-radius);
		font-size: 0.95rem;
		line-height: 1.2;
		cursor: pointer;
	}

	label.type-option.selected {
		border: 2px solid var(--pico-primary);
		background: var(--ql-selected-bg);
		font-weight: 600;
	}

	.type-option input {
		flex: none;
		margin: 0;
	}

	.type-hint {
		margin: 0.5rem 0 0;
		color: var(--pico-muted-color);
		font-size: 0.875rem;
	}

	legend {
		font-weight: 600;
	}

	.rows legend {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0 1rem;
		width: 100%;
	}

	legend small {
		color: var(--pico-muted-color);
		font-weight: 400;
	}

	.hint {
		display: block;
		margin: -0.5rem 0 1rem;
		color: var(--pico-muted-color);
		font-size: 0.875rem;
	}

	.grid-2 {
		display: grid;
		gap: 0 1rem;
	}

	@media (min-width: 576px) {
		.grid-2 {
			grid-template-columns: 1fr 1fr;
		}
	}

	/* Rows of pairs and items: one bordered line with inline controls. */
	.row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.25rem 0.5rem 0.25rem 0.9rem;
		margin-bottom: 0.5rem;
		border: 1px solid var(--pico-form-element-border-color);
		border-radius: var(--pico-border-radius);
	}

	/* Answer options: a real text field, and below it "Correct", ↑ ↓ and ×. */
	.answers-hint {
		margin: 0 0 0.75rem;
		color: var(--pico-muted-color);
		font-size: 0.875rem;
	}

	/* Fieldsets grow to their content's minimum width by default; let the answer rows shrink instead. */
	.answers {
		min-inline-size: 0;
	}

	.answer {
		/* The row is grey (--ql-surface), so its inputs need a darker border than on white:
		   #7d8699 is 3.3:1 on the light surface and lighter than the dark theme's border (WCAG 1.4.11). */
		--pico-form-element-border-color: #7d8699;
		display: grid;
		gap: 0.4rem;
		margin-bottom: 0.5rem;
		padding: 0.5rem;
		border: 1px solid var(--pico-form-element-border-color);
		border-radius: var(--pico-border-radius);
		background: var(--ql-surface);
	}

	/* Correct answers: thicker green border, and "✓ Correct" on the toggle (not colour alone). */
	.answer.correct {
		border: 2px solid var(--ql-success);
		padding: calc(0.5rem - 1px);
	}

	.answer .answer-text {
		margin: 0;
	}

	.answer.correct .answer-text {
		font-weight: 600;
	}

	.field-error {
		margin: 0;
		color: var(--ql-danger);
		font-size: 0.875rem;
	}

	.answer-tools {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}

	.spacer {
		flex: 1;
	}

	.correct-toggle {
		flex: 0 1 auto;
		width: auto;
		min-width: 0;
		min-height: 2.75rem;
		margin: 0;
		padding: 0.35rem 0.6rem;
		border: 1px solid var(--pico-form-element-border-color);
		background: transparent;
		color: inherit; /* Pico sets --pico-color to white inside buttons */
		font-size: 0.9rem;
	}

	/* A fixed width on wider screens, so the row doesn't jump when "Mark as correct" becomes "✓ Correct". */
	@media (min-width: 400px) {
		.correct-toggle {
			min-width: 9.5rem;
		}
	}

	.correct-toggle .check {
		margin-right: 0.35rem;
	}

	.correct-toggle:hover {
		border-color: var(--ql-success);
	}

	.correct-toggle[aria-pressed='true'] {
		border-color: var(--ql-success);
		background: var(--ql-success);
		color: var(--ql-on-success);
		font-weight: 600;
	}

	.row input[type='text'] {
		flex: 1;
		min-width: 0;
		margin: 0;
		border: 0;
		background: transparent;
	}

	.answer.correct input[type='text'] {
		font-weight: 600;
	}

	.items {
		padding: 0;
		margin: 0;
	}

	.items li {
		list-style: none;
	}

	.num {
		flex: none;
		min-width: 1.5rem;
		color: var(--pico-muted-color);
	}

	.arrow {
		flex: none;
		color: var(--pico-muted-color);
	}

	/* On narrow screens a pair takes two lines: the left item, and its match below it. */
	@media (max-width: 575px) {
		.pair {
			display: grid;
			grid-template-columns: 1.5rem 1fr 2.75rem;
			grid-template-areas:
				'num left remove'
				'arrow right .';
			row-gap: 0;
		}

		.pair .num {
			grid-area: num;
		}

		.pair input[id^='left-'] {
			grid-area: left;
		}

		.pair .arrow {
			grid-area: arrow;
		}

		.pair input[id^='right-'] {
			grid-area: right;
			border-top: 1px dashed var(--pico-muted-border-color);
			border-radius: 0;
		}

		.pair .remove {
			grid-area: remove;
		}
	}

	.remove,
	.move {
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		margin: 0;
		border: 0;
		font-size: 1.3rem;
		line-height: 1;
	}

	.move {
		font-size: 1.1rem;
	}

	/* Explanation of a wrong answer, indented under its answer row. */
	.why {
		margin: -0.1rem 0 0.9rem 0.9rem;
		font-size: 0.875rem;
	}

	.why:has(textarea) {
		padding-left: 0.75rem;
		border-left: 2px solid var(--pico-muted-border-color);
	}

	.why textarea {
		margin-bottom: 0.4rem;
	}

	.add-why {
		font-size: 0.875rem;
	}

	.explanation {
		margin-bottom: 1.25rem;
	}

	.explanation label {
		font-weight: 600;
	}

	.explanation .hint {
		margin: -0.5rem 0 0;
	}
</style>
