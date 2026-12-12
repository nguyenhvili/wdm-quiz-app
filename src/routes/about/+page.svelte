<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
</script>

<svelte:head>
	<title>About QuizLab · QuizLab</title>
	<meta name="description" content="Licence, contact and privacy information for QuizLab.">
</svelte:head>

<Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'About QuizLab' }]} />

<h1>About QuizLab</h1>
<p class="lead">
	QuizLab is a free tool for creating, sharing and taking learning quizzes, with a focus on learning from mistakes. You
	don't need an account.
</p>

<nav aria-label="On this page" class="toc">
	<ul>
		<li><a href="#licence">Licence</a></li>
		<li><a href="#contact">Contact</a></li>
		<li><a href="#privacy">Privacy</a></li>
	</ul>
</nav>

<section id="licence" aria-labelledby="licence-heading">
	<h2 id="licence-heading">Licence</h2>
	<p>
		The QuizLab application – its code, design and logo – is © 2026 QuizLab s.r.o. All rights reserved. It may not be
		copied or redistributed without permission.
	</p>
	<p>Quizzes belong to the people who write them:</p>
	<ul>
		<li>As the author, you keep the rights to your questions and explanations.</li>
		<li>By saving a quiz, you allow QuizLab to store it and show it to people who have its link.</li>
		<li>
			If you make a quiz <strong>public</strong>, you also allow other users to take it and to make their own copy of it,
			which they can then change.
		</li>
	</ul>
</section>

<section id="contact" aria-labelledby="contact-heading">
	<h2 id="contact-heading">Contact</h2>
	<p>E-mail: <a href="mailto:hello@quizlab.example">hello@quizlab.example</a> (example address)</p>
	<p>
		QuizLab is a student project created for the course Web Design Methodology at Comenius University in Bratislava;
		QuizLab s.r.o. is a fictional company.
	</p>
</section>

<section id="privacy" aria-labelledby="privacy-heading">
	<h2 id="privacy-heading">Privacy</h2>
	<p>
		QuizLab collects as little data as possible. There are no user accounts and no registration. QuizLab itself
		doesn't set any cookies and doesn't use analytics or advertising.
	</p>

	<h3>What is stored on our server</h3>
	<p>Only the quizzes themselves and what's needed to find and edit them:</p>
	<ul>
		<li>the quiz content: title, description, tags, questions, answers and explanations,</li>
		<li>whether the quiz is public or unlisted,</li>
		<li>when the quiz was created and last changed,</li>
		<li>
			a fingerprint (SHA-256 hash) of the quiz's edit key – not the key itself, so it can't be recovered even from the
			database,
		</li>
		<li>
			a counter of how many times the quiz was started, used to sort the catalogue by popularity. It is just a number;
			nothing is recorded about who started the quiz.
		</li>
	</ul>
	<p>
		<strong>Your answers and results are never sent to the server.</strong> A quiz is evaluated in your browser.
	</p>
	<p>Don't put personal information in a quiz: anyone with its link can read it, and anyone can find a public quiz.</p>

	<h3>What is stored in your browser</h3>
	<p>To make the app personal without an account, QuizLab keeps a few lists in your browser's local storage:</p>
	<ul>
		<li><strong>My quizzes</strong> – quizzes you created here, with their title and private edit link,</li>
		<li><strong>Recently taken</strong> – quizzes you took, with the date and your last score,</li>
		<li><strong>Favourites</strong> – quizzes you marked as favourite,</li>
		<li><strong>Shared with you</strong> – quizzes you opened from a shared link, with the date you opened them,</li>
		<li>quizzes you hid from the home screen, and whether the catalogue should hide quizzes you've already taken.</li>
	</ul>
	<p>This data never leaves your device and isn't sent to us. You can delete it at any time:</p>
	<ul>
		<li>remove single quizzes from the home screen with their × button,</li>
		<li>clear your history of taken quizzes with “Clear history” in the <a href="/quizzes">catalogue</a>,</li>
		<li>
			or delete everything by clearing this site's data in your browser settings. Save your edit links first – without
			them, you can't edit your quizzes any more.
		</li>
	</ul>

	<h3>Hosting</h3>
	<p>
		QuizLab runs on Cloudflare. To deliver pages and protect the service from attacks, Cloudflare processes technical
		data such as your IP address, according to its own privacy policy. QuizLab has request logging turned off, so we
		don't keep logs of your visits.
	</p>
</section>

<style>
	.lead {
		font-size: 1.1rem;
	}

	.toc ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.25rem;
		padding: 0;
	}

	.toc li {
		list-style: none;
	}

	section {
		margin-top: 2rem;
		scroll-margin-top: 1rem;
	}

	h3 {
		font-size: 1.1rem;
		margin-top: 1.5rem;
	}
</style>
