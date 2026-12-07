<!--
	"Share quiz" screen of the editor, also shown right after a new quiz is saved.
	The share link comes first; the private edit link is kept visibly apart, with a warning.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { formatQuizCode } from '#lib/quizCode.js';
	import { copyText, editUrl as makeEditUrl, shareUrl as makeShareUrl } from '#lib/share.js';

	let { id, title, editToken }: { id: string; title: string; editToken: string } = $props();

	const shareUrl = $derived(makeShareUrl(page.url.origin, id));
	const editUrl = $derived(makeEditUrl(page.url.origin, id, editToken));

	let status = $state('');
	let shareInput = $state<HTMLInputElement>();
	let editInput = $state<HTMLInputElement>();

	async function copy(text: string, what: string, input: HTMLInputElement | undefined) {
		if (await copyText(text)) {
			status = `${what} copied.`;
		} else {
			input?.select();
			status = `Couldn't copy automatically. The ${what.toLowerCase()} is selected, press Ctrl+C to copy it.`;
		}
	}
</script>

<h2>{title}</h2>
<p class="muted">Send this link to the people who should take the quiz. They don't need an account.</p>

<label for="share-link">Share link</label>
<input id="share-link" type="text" readonly value={shareUrl} bind:this={shareInput} />
<button type="button" class="full-width" onclick={() => copy(shareUrl, 'Share link', shareInput)}>
	Copy share link
</button>
<small class="muted">The share link only lets people take the quiz, never edit it.</small>

<p class="code-row">
	<span>Or tell them the quiz code</span>
	<strong class="code">{formatQuizCode(id)}</strong>
</p>

<p class="status" role="status">{status}</p>

<section class="notice private" aria-labelledby="edit-link-heading">
	<h3 id="edit-link-heading">Your private edit link</h3>
	<p>
		Only for you: anyone with this link can edit or delete the quiz. It's remembered in “My quizzes” in this
		browser, but save it somewhere safe too – without it, the quiz can't be edited anymore.
	</p>
	<label for="edit-link">Edit link (private)</label>
	<input id="edit-link" type="text" readonly value={editUrl} bind:this={editInput} />
	<button type="button" class="outline full-width" onclick={() => copy(editUrl, 'Edit link', editInput)}>
		Copy edit link
	</button>
</section>

<a href="/q/{id}" role="button" class="secondary outline full-width">Go to the quiz page</a>

<style>
	h2 {
		margin-bottom: 0.25rem;
		overflow-wrap: anywhere;
	}

	small.muted {
		display: block;
		margin: -0.5rem 0 0.75rem;
	}

	.code-row {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: 0 1rem;
		margin: 1.25rem 0 0.5rem;
		font-weight: 600;
	}

	.code {
		font-size: 1.5rem;
		letter-spacing: 0.12em;
		font-family: var(--pico-font-family-monospace);
	}

	.private {
		margin-top: 1rem;
	}

	.private h3 {
		font-size: 1.05rem;
		margin-bottom: 0.5rem;
	}

	.private button {
		margin-bottom: 0;
	}

	.status {
		min-height: 1.5em;
		text-align: center;
	}
</style>
