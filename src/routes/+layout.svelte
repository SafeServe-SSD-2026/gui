<script lang="ts">
	import type { LayoutProps } from './$types';
	import './layout.css';

	let { data, children }: LayoutProps = $props();
</script>

{#if data.loggedIn}
	<nav>
		<a href="/dishes">Dishes</a>
		<a href="/tables">Tables</a>
		<a href="/orders">Orders</a>
		<form method="POST" action="/logout"><button>Log out</button></form>
	</nav>
{/if}

<main>
	{@render children()}
</main>