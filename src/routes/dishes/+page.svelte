<script lang="ts">
	import { formatPrice } from '#lib/utils/price.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<h1>Piatti</h1>

<ul>
	{#each data.dishes as dish (dish.id)}
		<li>
			{dish.name}: {formatPrice(dish.price)}
			{#if !dish.available}(non disponibile){/if}
		</li>
	{:else}
		<li>Nessun piatto.</li>
	{/each}
</ul>