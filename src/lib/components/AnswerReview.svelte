<!--
	Feedback for one answered question (F3, F4): whether it was correct, what the user answered,
	the correct answer, why the user's answer is wrong and why the correct answer is right.
	Correctness is always shown as text and an icon, never by colour alone.
-->
<script lang="ts">
	import { isAnswered, isCorrect, numericAnswerText, type Answer } from '#lib/quiz.js';
	import type { Question } from '#lib/types.js';

	let { question, answer, id }: { question: Question; answer: Answer; id?: string } = $props();

	const answered = $derived(isAnswered(answer));
	const correct = $derived(isCorrect(question, answer));

	/** Explanation of why the user's (wrong) answer is wrong, for types with one shared explanation. */
	const incorrectExplanation = $derived(
		!correct && question.type !== 'single' && question.type !== 'multiple' ? question.incorrectExplanation : undefined
	);
</script>

<div class="review" class:correct class:incorrect={!correct}>
	<p class="verdict" {id} tabindex="-1">
		{#if correct}
			<span aria-hidden="true">✓</span> Correct
		{:else if answered}
			<span aria-hidden="true">✗</span> Incorrect
		{:else}
			<span aria-hidden="true">–</span> Not answered
		{/if}
	</p>

	{#if question.type === 'single' || question.type === 'multiple'}
		{@const chosen = answer.type === 'single' ? [answer.optionId] : answer.type === 'multiple' ? answer.optionIds : []}
		<ul class="options">
			{#each question.options as option (option.id)}
				{@const picked = chosen.includes(option.id)}
				<li class:right={option.correct} class:wrong={picked && !option.correct}>
					<span class="option-text">{option.text}</span>
					<span class="tags">
						{#if picked}<span class="tag">Your answer</span>{/if}
						{#if option.correct}
							<span class="tag tag-correct"><span aria-hidden="true">✓ </span>Correct answer</span>
						{/if}
						{#if option.correct && !picked && question.type === 'multiple'}
							<span class="tag">You missed this</span>
						{/if}
					</span>
					{#if picked && !option.correct && option.explanation}
						<p class="why"><strong>Why it's wrong:</strong> {option.explanation}</p>
					{/if}
				</li>
			{/each}
		</ul>
	{:else if question.type === 'truefalse'}
		<dl class="compare">
			<div>
				<dt>Your answer</dt>
				<dd>{answer.type === 'truefalse' && answer.value !== null ? (answer.value ? 'True' : 'False') : '—'}</dd>
			</div>
			<div>
				<dt>Correct answer</dt>
				<dd>{question.correct ? 'True' : 'False'}</dd>
			</div>
		</dl>
	{:else if question.type === 'numeric'}
		<dl class="compare">
			<div>
				<dt>Your answer</dt>
				<dd>{answer.type === 'numeric' && answer.text.trim() ? answer.text.trim() : '—'}</dd>
			</div>
			<div>
				<dt>Correct answer</dt>
				<dd>{numericAnswerText(question)}</dd>
			</div>
		</dl>
	{:else if question.type === 'matching'}
		{@const choices = answer.type === 'matching' ? answer.choices : []}
		<div class="table-wrap">
			<table>
				<thead>
					<tr>
						<th scope="col">Item</th>
						<th scope="col">Your match</th>
						<th scope="col">Correct match</th>
					</tr>
				</thead>
				<tbody>
					{#each question.pairs as pair, i (pair.left)}
						{@const ok = choices[i] === pair.right}
						<tr>
							<th scope="row">{pair.left}</th>
							<td class:wrong={!ok}>
								<span class="visually-hidden">{ok ? 'correct:' : 'incorrect:'}</span>
								<span aria-hidden="true">{ok ? '✓' : '✗'}</span>
								{choices[i] ?? '—'}
							</td>
							<td>{pair.right}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else if question.type === 'ordering'}
		{@const order = answer.type === 'ordering' ? answer.order : []}
		<div class="orders">
			<div>
				<h4>Your order</h4>
				<ol>
					{#each order as item, i (item)}
						{@const ok = question.items[i] === item}
						<li class:wrong={!ok}>
							<span aria-hidden="true">{ok ? '✓' : '✗'}</span>
							{item}
							<span class="visually-hidden">({ok ? 'correct position' : 'wrong position'})</span>
						</li>
					{/each}
				</ol>
			</div>
			<div>
				<h4>Correct order</h4>
				<ol>
					{#each question.items as item (item)}<li>{item}</li>{/each}
				</ol>
			</div>
		</div>
	{/if}

	{#if incorrectExplanation && answered}
		<p class="why"><strong>Why your answer is wrong:</strong> {incorrectExplanation}</p>
	{/if}
	{#if question.explanation}
		<p class="explanation"><strong>Explanation:</strong> {question.explanation}</p>
	{/if}
</div>

<style>
	.review {
		padding: 0.75rem 1rem;
		margin-bottom: 1rem;
		border-left: 4px solid var(--ql-danger);
		border-radius: var(--pico-border-radius);
		background: var(--ql-surface);
	}

	.review.correct {
		border-left-color: var(--ql-success);
	}

	.verdict {
		margin-bottom: 0.5rem;
		font-weight: 700;
		color: var(--ql-danger);
	}

	.correct .verdict {
		color: var(--ql-success);
	}

	.verdict:focus {
		outline: none;
	}

	.options {
		padding: 0;
		margin: 0 0 0.75rem;
	}

	.options li {
		list-style: none;
		margin: 0 0 0.4rem;
		padding: 0.45rem 0.75rem;
		border: 1px solid var(--pico-muted-border-color);
		border-radius: var(--pico-border-radius);
		background: var(--pico-background-color);
	}

	.options li.right {
		border: 2px solid var(--ql-success);
	}

	.options li.wrong {
		border: 2px dashed var(--ql-danger);
	}

	.option-text,
	.why,
	.explanation,
	td,
	th,
	.orders li {
		overflow-wrap: anywhere;
		white-space: pre-line;
	}

	.tags {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin-left: 0.4rem;
		vertical-align: middle;
	}

	.tag {
		padding: 0 0.5rem;
		border: 1px solid var(--pico-muted-border-color);
		border-radius: 999px;
		font-size: 0.8rem;
		white-space: nowrap;
	}

	.tag-correct {
		border-color: var(--ql-success);
		color: var(--ql-success);
		font-weight: 600;
	}

	.options .why {
		margin: 0.35rem 0 0;
		font-size: 0.9rem;
	}

	.compare {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
		gap: 0.5rem;
		margin: 0 0 0.75rem;
	}

	.compare div {
		padding: 0.4rem 0.75rem;
		border-radius: var(--pico-border-radius);
		background: var(--pico-background-color);
	}

	.compare dt {
		font-size: 0.8rem;
		color: var(--pico-muted-color);
	}

	.compare dd {
		margin: 0;
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.table-wrap {
		overflow-x: auto;
	}

	table {
		margin-bottom: 0.75rem;
	}

	td.wrong {
		color: var(--ql-danger);
		font-weight: 600;
	}

	.orders {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
		gap: 0 1rem;
	}

	.orders h4 {
		margin-bottom: 0.25rem;
		font-size: 0.9rem;
	}

	.orders li.wrong {
		color: var(--ql-danger);
		font-weight: 600;
	}

	.why,
	.explanation {
		margin-bottom: 0.5rem;
	}

	.review > :last-child {
		margin-bottom: 0;
	}
</style>
