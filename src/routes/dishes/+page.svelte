<script lang="ts">
	import { enhance } from '$app/forms';
	import { categories } from '#lib/utils/categories.ts';
	import { formatPrice } from '#lib/utils/price.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<h1>Dishes</h1>

<p><a href="/dishes/new">New dish</a></p>

<p>
	Category:
	<a href="/dishes" aria-current={data.category === null ? 'true' : undefined}>All</a>
	{#each Object.entries(categories) as [code, label] (code)}
		{' '}<a href="/dishes?category={code}" aria-current={data.category === code ? 'true' : undefined}>{label}</a>
	{/each}
</p>

{#if form?.message}<p role="alert">{form.message}</p>{/if}

<ul>
	{#each data.dishes as dish (dish.id)}
		<li>
			{dish.name} ({categories[dish.category]}): {formatPrice(dish.price)}
			{#if !dish.available}(not available){/if}
			<a href="/dishes/{dish.id}">Edit</a>
			<form
				method="POST"
				action="?/delete"
				use:enhance={({ cancel }) => {
					if (!confirm(`Delete ${dish.name}?`)) cancel();
				}}
			>
				<input type="hidden" name="id" value={dish.id} />
				<button>Delete</button>
			</form>
		</li>
	{:else}
		<li>No dishes.</li>
	{/each}
</ul>

<style>
	li form {
		display: inline;
	}

	a[aria-current] {
		font-weight: bold;
		text-decoration: underline;
	}
</style>