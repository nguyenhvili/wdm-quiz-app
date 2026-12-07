<!--
	Public catalogue and search (F6). Filters live in the URL (a plain GET form, so it works without
	JavaScript and every result page can be bookmarked or shared). The "taken" marks and hiding happen only in
	the browser: the history of taken quizzes is never sent to the server.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { catalogueHref, LENGTH_LABELS, SORT_LABELS } from '#lib/catalogue.js';
	import { percent } from '#lib/quiz.js';
	import { hideTakenInCatalogue, takenQuizzes } from '#lib/storage.js';
	import type { TakenQuiz } from '#lib/types.js';

	let { data } = $props();
	const query = $derived(data.query);

	// ---- Browser-only history ----------------------------------------------------------------

	let taken = $state<Map<string, TakenQuiz>>(new Map());
	let hideTaken = $state(false);
	let confirmClear = $state(false);

	onMount(() => {
		taken = new Map(takenQuizzes.list().map((t) => [t.id, t]));
		hideTaken = hideTakenInCatalogue.get();
	});

	function setHideTaken(value: boolean) {
		hideTaken = value;
		hideTakenInCatalogue.set(value);
	}

	function clearHistory() {
		takenQuizzes.clear();
		taken = new Map();
		setHideTaken(false);
	}

	const shown = $derived(hideTaken ? data.quizzes.filter((q) => !taken.has(q.id)) : data.quizzes);
	const hiddenCount = $derived(data.quizzes.length - shown.length);

	// ---- Filters -----------------------------------------------------------------------------

	/** Selected tags first (even if no longer popular), then the most used ones. */
	const tagChoices = $derived([...new Set([...query.tags, ...data.popularTags])]);
	const filtered = $derived(!!(query.q || query.tags.length || query.length));

	/** Checkboxes and selects apply right away; the text search waits for Enter or the Search button. */
	function autoSubmit(e: Event) {
		const target = e.target as HTMLInputElement | HTMLSelectElement;
		if (target.name !== 'q') target.form?.requestSubmit();
	}

	const page = (n: number) => catalogueHref({ ...query, page: n });
	const tagHref = (tag: string) => catalogueHref({ ...query, tags: [...new Set([...query.tags, tag])], page: 1 });

	/** Page links around the current page, e.g. 1 … 4 5 6 … 12 */
	const pageLinks = $derived.by(() => {
		const { pageCount } = data;
		const current = query.page;
		const set = new Set([1, pageCount, current - 1, current, current + 1].filter((n) => n >= 1 && n <= pageCount));
		const sorted = [...set].sort((a, b) => a - b);
		const out: (number | 'gap')[] = [];
		sorted.forEach((n, i) => {
			if (i > 0 && n - sorted[i - 1] > 1) out.push('gap');
			out.push(n);
		});
		return out;
	});

	const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
	const quizzes = (count: number) => (count === 1 ? '1 quiz' : `${count} quizzes`);
	const resultText = $derived(
		data.total === 0
			? 'No quizzes found'
			: `${quizzes(data.total)}${data.pageCount > 1 ? ` · page ${query.page} of ${data.pageCount}` : ''}`
	);
</script>

<svelte:head>
	<title>{query.q ? `“${query.q}” · ` : ''}Catalogue · QuizLab</title>
</svelte:head>

<Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Catalogue' }]} />
<h1>Catalogue</h1>

<!-- <search> rather than role="search": Pico styles [role=search] as a one-line input group. -->
<search class="filters">
	<form
		method="get"
		action="/quizzes"
		data-sveltekit-keepfocus
		data-sveltekit-noscroll
		onchange={autoSubmit}
	>
		<div class="search">
			<label for="search" class="visually-hidden">Search by title or tag</label>
			<input id="search" type="search" name="q" value={query.q} placeholder="Search by title or tag" maxlength="200" />
			<button type="submit">Search</button>
		</div>

		{#if tagChoices.length}
			<fieldset class="tags">
				<legend>Tags <small class="muted">– quizzes with all selected tags</small></legend>
				<ul class="tag-list">
					{#each tagChoices as tag (tag)}
						{@const checked = query.tags.includes(tag)}
						<li>
							<label class="tag-choice" class:selected={checked}>
								<input type="checkbox" name="tags" value={tag} {checked} />
								{tag}
							</label>
						</li>
					{/each}
				</ul>
			</fieldset>
		{/if}

		<div class="selects">
			<label>
				Length
				<select name="length" value={query.length ?? ''}>
					<option value="">Any length</option>
					{#each Object.entries(LENGTH_LABELS) as [value, label] (value)}
						<option {value}>{label}</option>
					{/each}
				</select>
			</label>
			<label>
				Sort by
				<select name="sort" value={query.sort}>
					{#each Object.entries(SORT_LABELS) as [value, label] (value)}
						<option {value}>{label}</option>
					{/each}
				</select>
			</label>
		</div>
	</form>
</search>

<div class="result-bar">
	<p role="status">
		{resultText}
		{#if filtered}· <a href="/quizzes">Clear filters</a>{/if}
	</p>
	{#if taken.size}
		<div class="history">
			<label>
				<input
					type="checkbox"
					role="switch"
					checked={hideTaken}
					onchange={(e) => setHideTaken(e.currentTarget.checked)}
				/>
				Hide quizzes I've taken
			</label>
			<button type="button" class="link-button" onclick={() => (confirmClear = true)}>Clear history</button>
		</div>
	{/if}
</div>

{#if data.total === 0}
	<div class="notice">
		{#if filtered}
			<p><strong>No public quiz matches these filters.</strong></p>
			<p>Try fewer tags, another length, or different words.</p>
			<a href="/quizzes" role="button" class="secondary outline">Clear filters</a>
		{:else}
			<p><strong>There are no public quizzes yet.</strong></p>
			<p>Create one and make it public to see it here.</p>
			<a href="/new" role="button">Create a quiz</a>
		{/if}
	</div>
{:else}
	{#if hiddenCount}
		<p class="muted">
			{quizzes(hiddenCount)} on this page hidden because you've taken
			{hiddenCount === 1 ? 'it' : 'them'}.
			<button type="button" class="link-button" onclick={() => setHideTaken(false)}>Show them</button>
		</p>
	{/if}

	<ul class="cards">
		{#each shown as quiz (quiz.id)}
			{@const last = taken.get(quiz.id)}
			<li class="card">
				<h2><a href="/q/{quiz.id}">{quiz.title}</a></h2>
				{#if quiz.description}<p class="description">{quiz.description}</p>{/if}
				{#if quiz.tags.length}
					<ul class="chip-list" aria-label="Tags">
						{#each quiz.tags as tag (tag)}
							<li>
								<a class="chip" href={tagHref(tag)} aria-label="Filter by tag {tag}">{tag}</a>
							</li>
						{/each}
					</ul>
				{/if}
				<p class="meta">
					<span>{plural(quiz.questionCount, 'question')}</span>
					{#if last}
						<span class="taken">
							<span aria-hidden="true">✓</span> Taken · last score {percent(last.score)}
						</span>
					{/if}
				</p>
			</li>
		{/each}
	</ul>

	{#if data.pageCount > 1}
		<nav class="pagination" aria-label="Pages">
			<ul>
				<li>
					{#if query.page > 1}
						<a href={page(query.page - 1)} rel="prev">← Previous</a>
					{:else}
						<span class="disabled" aria-hidden="true">← Previous</span>
					{/if}
				</li>
				{#each pageLinks as n, i (i)}
					<li>
						{#if n === 'gap'}
							<span aria-hidden="true">…</span>
						{:else if n === query.page}
							<span class="current" aria-current="page">
								<span class="visually-hidden">Page </span>{n}
							</span>
						{:else}
							<a href={page(n)}><span class="visually-hidden">Page </span>{n}</a>
						{/if}
					</li>
				{/each}
				<li>
					{#if query.page < data.pageCount}
						<a href={page(query.page + 1)} rel="next">Next →</a>
					{:else}
						<span class="disabled" aria-hidden="true">Next →</span>
					{/if}
				</li>
			</ul>
		</nav>
	{/if}
{/if}

<ConfirmDialog
	bind:open={confirmClear}
	title="Clear your history?"
	message="Removes all quizzes and scores from “Recently taken” in this browser. The quizzes themselves stay in the catalogue."
	confirmLabel="Clear history"
	onconfirm={clearHistory}
/>

<style>
	.filters {
		margin-bottom: 0.5rem;
	}

	.search {
		display: flex;
		gap: 0.5rem;
	}

	.search input {
		margin: 0;
	}

	.search button {
		width: auto;
		margin: 0;
	}

	.tags {
		margin: 1rem 0 0.5rem;
	}

	.tags legend {
		font-weight: 600;
		margin-bottom: 0.4rem;
	}

	.tags legend small {
		font-weight: 400;
	}

	.tag-list {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		padding: 0;
		margin: 0;
	}

	.tag-list li {
		list-style: none;
		margin: 0;
	}

	/* A tag checkbox styled as a chip; the real checkbox stays visible for clarity and keyboard use. */
	label.tag-choice {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		margin: 0;
		padding: 0.3rem 0.75rem;
		min-height: 2.5rem;
		border: 1px solid var(--pico-muted-border-color);
		border-radius: 999px;
		font-size: 0.9rem;
		cursor: pointer;
	}

	label.tag-choice.selected {
		background: var(--ql-selected-bg);
		border: 2px solid var(--ql-gold);
		font-weight: 600;
	}

	.tag-choice input {
		margin: 0;
	}

	.selects {
		display: grid;
		gap: 0 1rem;
		margin-top: 0.75rem;
	}

	/* Side by side from 360 px, so the filters don't push the results off the first screen on phones. */
	@media (min-width: 360px) {
		.selects {
			grid-template-columns: 1fr 1fr;
		}
	}

	.result-bar {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem 1.5rem;
		margin-bottom: 1rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--pico-muted-border-color);
	}

	.result-bar p {
		margin: 0;
		font-weight: 600;
	}

	.history {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
	}

	.history label {
		margin: 0;
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr));
		gap: 0.75rem;
		padding: 0;
		margin: 0 0 1.5rem;
	}

	.card {
		display: flex;
		flex-direction: column;
		list-style: none;
		margin: 0;
		padding: 1rem;
		border: 1px solid var(--pico-muted-border-color);
		border-radius: var(--pico-border-radius);
		background: var(--pico-card-background-color);
	}

	.card h2 {
		font-size: 1.1rem;
		margin-bottom: 0.4rem;
		overflow-wrap: anywhere;
	}

	.description {
		margin-bottom: 0.6rem;
		font-size: 0.9rem;
		color: var(--pico-muted-color);
		overflow-wrap: anywhere;
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.card .chip-list {
		margin-bottom: 0.6rem;
	}

	.card .chip {
		text-decoration: none;
		color: var(--pico-color);
	}

	.card .chip:hover {
		border-color: var(--pico-primary);
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.25rem 1rem;
		margin: auto 0 0;
		font-size: 0.875rem;
		color: var(--pico-muted-color);
	}

	.taken {
		font-weight: 600;
		color: var(--ql-success);
	}

	.pagination ul {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 0.25rem;
		padding: 0;
	}

	.pagination li {
		list-style: none;
		padding: 0;
	}

	.pagination a,
	.pagination span {
		display: inline-block;
		min-width: 2.75rem;
		padding: 0.5rem 0.75rem;
		text-align: center;
		border-radius: var(--pico-border-radius);
	}

	.pagination .current {
		background: var(--pico-primary-background);
		color: var(--pico-primary-inverse);
		font-weight: 700;
	}

	.pagination .disabled {
		color: var(--pico-muted-color);
	}
</style>
