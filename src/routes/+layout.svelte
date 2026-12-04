<script lang="ts">
	import type { LayoutProps } from './$types';
	import './layout.css';

	let { data, children }: LayoutProps = $props();
</script>

{#if data.loggedIn}
	<nav>
		<a href="/dishes">Piatti</a>
		<form method="POST" action="/logout"><button>Esci</button></form>
	</nav>
{/if}

<main>
	{@render children()}
</main>