<!--
	Answer controls for one question while taking a quiz (F3). Edits `answer` in place.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { parseNumber } from '#lib/editor.js';
	import type { Answer } from '#lib/quiz.js';
	import type { Question } from '#lib/types.js';

	let { question, answer = $bindable() }: { question: Question; answer: Answer } = $props();

	const uid = $props.id();

	async function moveItem(i: number, by: -1 | 1) {
		if (answer.type !== 'ordering') return;
		const list = answer.order;
		[list[i], list[i + by]] = [list[i + by], list[i]];
		answer.touched = true;
		// Keep focus on the moved item (or its other arrow at the ends of the list).
		await tick();
		const to = i + by;
		const dir = by < 0 ? 'up' : 'down';
		const other = by < 0 ? 'down' : 'up';
		const button = document.getElementById(`${uid}-${dir}-${to}`) as HTMLButtonElement | null;
		(button && !button.disabled ? button : document.getElementById(`${uid}-${other}-${to}`))?.focus();
		status = `“${list[to]}” moved to position ${to + 1} of ${list.length}.`;
	}

	let status = $state('');

	const numericInvalid = $derived(
		answer.type === 'numeric' && answer.text.trim() !== '' && parseNumber(answer.text) === null
	);
</script>

{#if question.type === 'single' && answer.type === 'single'}
	{@const a = answer}
	<fieldset>
		<legend class="visually-hidden">Choose one answer</legend>
		<ul class="choice-list">
			{#each question.options as option (option.id)}
				<li>
					<label class="choice" class:selected={a.optionId === option.id}>
						<input type="radio" name="{uid}-single" value={option.id} bind:group={a.optionId} />
						<span class="text">{option.text}</span>
					</label>
				</li>
			{/each}
		</ul>
	</fieldset>
{:else if question.type === 'multiple' && answer.type === 'multiple'}
	{@const a = answer}
	<fieldset>
		<legend class="visually-hidden">Choose all correct answers</legend>
		<ul class="choice-list">
			{#each question.options as option (option.id)}
				<li>
					<label class="choice" class:selected={a.optionIds.includes(option.id)}>
						<input type="checkbox" value={option.id} bind:group={a.optionIds} />
						<span class="text">{option.text}</span>
					</label>
				</li>
			{/each}
		</ul>
	</fieldset>
{:else if question.type === 'truefalse' && answer.type === 'truefalse'}
	{@const a = answer}
	<fieldset>
		<legend class="visually-hidden">The statement is</legend>
		<ul class="choice-list tf">
			{#each [true, false] as value (value)}
				<li>
					<label class="choice" class:selected={a.value === value}>
						<input type="radio" name="{uid}-tf" {value} bind:group={a.value} />
						{value ? 'True' : 'False'}
					</label>
				</li>
			{/each}
		</ul>
	</fieldset>
{:else if question.type === 'numeric' && answer.type === 'numeric'}
	{@const a = answer}
	<label for="{uid}-numeric">Your answer</label>
	<input
		id="{uid}-numeric"
		type="text"
		inputmode="decimal"
		autocomplete="off"
		placeholder="e.g. 42"
		bind:value={a.text}
		aria-invalid={numericInvalid ? true : undefined}
		aria-describedby="{uid}-numeric-hint"
	/>
	<small id="{uid}-numeric-hint" class="hint" class:error={numericInvalid}>
		{numericInvalid ? 'Enter a number, e.g. 42 or 3.14.' : 'Enter a number. Both 2.5 and 2,5 work.'}
	</small>
{:else if question.type === 'matching' && answer.type === 'matching'}
	{@const a = answer}
	<fieldset>
		<legend class="visually-hidden">Match each item with one on the right</legend>
		<ul class="pairs">
			{#each question.pairs as pair, i (pair.left)}
				<li class="pair">
					<label for="{uid}-match-{i}">{pair.left}</label>
					<select id="{uid}-match-{i}" bind:value={a.choices[i]}>
						<option value={null}>Choose a match…</option>
						{#each a.rights as right (right)}
							<option value={right}>{right}</option>
						{/each}
					</select>
				</li>
			{/each}
		</ul>
	</fieldset>
{:else if question.type === 'ordering' && answer.type === 'ordering'}
	{@const a = answer}
	<p class="hint" id="{uid}-order-hint">Use the arrows to move items. The first item goes at the top.</p>
	<ol class="items" aria-describedby="{uid}-order-hint">
		{#each a.order as item, i (item)}
			<li class="item">
				<span class="num" aria-hidden="true">{i + 1}.</span>
				<span class="text">{item}</span>
				<button
					type="button"
					id="{uid}-up-{i}"
					class="move secondary outline"
					aria-label="Move “{item}” up"
					disabled={i === 0}
					onclick={() => moveItem(i, -1)}>↑</button
				>
				<button
					type="button"
					id="{uid}-down-{i}"
					class="move secondary outline"
					aria-label="Move “{item}” down"
					disabled={i === a.order.length - 1}
					onclick={() => moveItem(i, 1)}>↓</button
				>
			</li>
		{/each}
	</ol>
	<p class="visually-hidden" role="status">{status}</p>
{/if}

<style>
	.text {
		overflow-wrap: anywhere;
		white-space: pre-line;
	}

	.tf {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
	}

	.tf li {
		margin: 0;
	}

	.hint {
		display: block;
		margin: -0.5rem 0 1rem;
		color: var(--pico-muted-color);
		font-size: 0.875rem;
	}

	.hint.error {
		color: var(--ql-danger);
	}

	p.hint {
		margin: 0 0 0.75rem;
	}

	.pairs,
	.items {
		padding: 0;
		margin: 0 0 1rem;
	}

	.pair,
	.item {
		list-style: none;
	}

	.pair {
		display: grid;
		gap: 0 1rem;
		align-items: center;
		margin-bottom: 0.75rem;
	}

	.pair label {
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.pair select {
		margin: 0;
	}

	@media (min-width: 576px) {
		.pair {
			grid-template-columns: 1fr 1fr;
		}
	}

	.item {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.25rem 0.5rem 0.25rem 0.9rem;
		margin-bottom: 0.5rem;
		border: 1px solid var(--pico-form-element-border-color);
		border-radius: var(--pico-border-radius);
	}

	.item .text {
		flex: 1;
	}

	.num {
		flex: none;
		min-width: 1.5rem;
		color: var(--pico-muted-color);
	}

	.move {
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		margin: 0;
		border: 0;
		font-size: 1.1rem;
		line-height: 1;
	}
</style>
