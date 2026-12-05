<script lang="ts">
	import DishForm from '#lib/components/DishForm.svelte';
	import { priceToInput } from '#lib/utils/price.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// dopo un errore mostriamo ciò che l'utente aveva scritto, altrimenti il piatto salvato
	let values = $derived(form?.values ?? { ...data.dish, price: priceToInput(data.dish.price) });
</script>

<h1>Edit {data.dish.name}</h1>

<DishForm {values} message={form?.message} />