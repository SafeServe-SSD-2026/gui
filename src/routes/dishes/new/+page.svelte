<script lang="ts">
	import DishForm from '#lib/components/DishForm.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	const empty = { name: '', category: 'APP', price: '', available: true };
</script>

<h1>New dish</h1>

<DishForm values={form?.values ?? empty} message={form?.message} />