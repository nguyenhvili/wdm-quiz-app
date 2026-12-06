<script lang="ts">
	import { onMount } from 'svelte';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import { page } from '$app/state';
	import { formatQuizCode } from '#lib/quizCode.js';
	import { copyText, editUrl, shareUrl } from '#lib/share.js';
	import { myQuizzes } from '#lib/storage.js';
	import type { MyQuiz } from '#lib/types.js';

	// localStorage only exists in the browser, so the list is read after mounting.
	let quizzes = $state<MyQuiz[] | null>(null);
	onMount(() => (quizzes = myQuizzes.list()));

	let status = $state('');

	async function copy(text: string, what: string) {
		status = (await copyText(text))
			? `${what} copied.`
			: `Couldn't copy automatically. Copy it from here: ${text}`;
	}
</script>

<svelte:head>
	<title>My quizzes · QuizLab</title>
</svelte:head>

<Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'My quizzes' }]} />
<h1>My quizzes</h1>
<p class="muted">
	Quizzes created or edited in this browser. The list is stored only on this device – if you clear your browser data,
	it's gone, so keep your edit links somewhere safe too.
</p>

<p class="status" role="status">{status}</p>

{#if quizzes === null}
	<p aria-busy="true">Loading your quizzes…</p>
{:else if quizzes.length === 0}
	<div class="notice">
		<p><strong>You haven't created a quiz in this browser yet.</strong></p>
		<p>Quizzes you create will appear here, with their edit links.</p>
		<a href="/new" role="button">Create a quiz</a>
	</div>
{:else}
	<ul class="my-list">
		{#each quizzes as quiz (quiz.id)}
			<li>
				<article>
					<h2><a href="/q/{quiz.id}">{quiz.title}</a></h2>
					<p class="muted">Quiz code {formatQuizCode(quiz.id)}</p>
					<div class="actions">
						<a href="/q/{quiz.id}/edit?key={encodeURIComponent(quiz.editToken)}" role="button">
							Edit <span class="visually-hidden">“{quiz.title}”</span>
						</a>
						<button
							type="button"
							class="outline"
							onclick={() => copy(shareUrl(page.url.origin, quiz.id), `Share link for “${quiz.title}”`)}
						>
							Share <span class="visually-hidden">“{quiz.title}”</span>
						</button>
						<a href="/q/{quiz.id}/play" role="button" class="secondary outline">
							Take quiz <span class="visually-hidden">“{quiz.title}”</span>
						</a>
					</div>
					<button
						type="button"
						class="link-button copy-edit"
						onclick={() => copy(editUrl(page.url.origin, quiz.id, quiz.editToken), `Private edit link for “${quiz.title}”`)}
					>
						Copy private edit link<span class="visually-hidden"> for “{quiz.title}”</span>
					</button>
				</article>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.my-list {
		padding: 0;
	}

	.my-list li {
		list-style: none;
	}

	.my-list article {
		margin-bottom: 1rem;
	}

	h2 {
		font-size: 1.15rem;
		margin-bottom: 0.25rem;
		overflow-wrap: anywhere;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.actions > * {
		flex: 1 1 7rem;
		margin: 0;
	}

	.copy-edit {
		margin-top: 0.75rem;
		font-size: 0.875rem;
	}

	/* Sticky, so the "copied" message is seen even far down the list. */
	.status:not(:empty) {
		position: sticky;
		top: 0.5rem;
		z-index: 5;
		padding: 0.5rem 0.75rem;
		border-radius: var(--pico-border-radius);
		background: var(--ql-selected-bg);
		color: var(--pico-color);
		overflow-wrap: anywhere;
	}
</style>
