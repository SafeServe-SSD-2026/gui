<script lang="ts">
	import { enhance } from '$app/forms';
	import ViewSwitch from '#lib/components/ViewSwitch.svelte';
	import type { Category } from '#lib/dto/index.ts';
	import { categories } from '#lib/utils/categories.ts';
	import { formatPrice } from '#lib/utils/price.ts';
	import { isManager } from '#lib/utils/roles.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// solo i manager possono creare, modificare ed eliminare piatti: ai camerieri non mostriamo i bottoni
	let manager = $derived(isManager(data.user));

	// costruisce l'indirizzo della pagina tenendo insieme categoria e vista,
	// così cambiando una delle due l'altra non si perde
	function href(category: string | null, view: string) {
		const params = new URLSearchParams();
		if (category) params.set('category', category);
		if (view === 'list') params.set('view', 'list');
		const query = params.toString();
		return query ? `/dishes?${query}` : '/dishes';
	}

	// nella griglia i piatti sono divisi per categoria; le categorie vuote non compaiono
	let sections = $derived(
		(Object.keys(categories) as Category[])
			.map((code) => ({ code, dishes: data.dishes.filter((dish) => dish.category === code) }))
			.filter((section) => section.dishes.length > 0)
	);
</script>

<h1>Dishes</h1>

<!-- prima riga: "+ New dish" a sinistra, scelta lista/griglia a destra -->
<div class="toolbar">
	{#if manager}<a class="new" href="/dishes/new">+ New dish</a>{/if}

	<ViewSwitch view={data.view} href={(view) => href(data.category, view)} />
</div>

<!-- seconda riga: filtro per categoria -->
<nav class="pills categories" aria-label="Category">
	<a href={href(null, data.view)} aria-current={data.category === null ? 'true' : undefined}>All</a>
	{#each Object.entries(categories) as [code, label] (code)}
		<a href={href(code, data.view)} aria-current={data.category === code ? 'true' : undefined}>{label}</a>
	{/each}
</nav>

{#if form?.message}<p role="alert">{form.message}</p>{/if}

{#if data.view === 'list'}
	<ul>
		{#each data.dishes as dish (dish.id)}
			<li>
				<span class="name">
					{dish.name}
					<small class="muted">{categories[dish.category]}</small>
				</span>
				{#if !dish.available}<span class="off">Not available</span>{/if}
				<strong>{formatPrice(dish.price)}</strong>
				{#if manager}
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
				{/if}
			</li>
		{:else}
			<li class="muted">No dishes.</li>
		{/each}
	</ul>
{:else}
	{#each sections as section (section.code)}
		<h2 class="section-title">{categories[section.code]}</h2>
		<div class="tiles">
			{#each section.dishes as dish (dish.id)}
				<div class="tile" class:unavailable={!dish.available}>
					<span class="tile-title">{dish.name}</span>
					<span class="muted">{formatPrice(dish.price)}</span>
					{#if !dish.available}<span class="off">Not available</span>{/if}

					{#if manager}
						<div class="actions">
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
						</div>
					{/if}
				</div>
			{/each}
		</div>
	{:else}
		<p class="muted">No dishes.</p>
	{/each}
{/if}

<style>
	.categories {
		margin-bottom: 1rem;
	}

	/* "+ New dish" con l'aspetto di un bottone */
	.new {
		display: inline-block;
		padding: 0.45rem 1rem;
		color: #fff;
		background: var(--accent);
		border-radius: 8px;
		font-weight: 600;
	}

	.new:hover {
		color: #fff;
		background: var(--accent-hover);
		text-decoration: none;
	}

	/* lista: il nome occupa lo spazio libero, il resto va a destra */
	.name {
		display: flex;
		flex: 1;
		flex-direction: column;
	}

	/* etichetta "Not available" */
	.off {
		padding: 0.1rem 0.5rem;
		color: var(--danger);
		background: var(--danger-soft);
		border-radius: 999px;
		font-size: 0.8rem;
		font-weight: 600;
	}

	/* griglia: i piatti non disponibili sono sbiaditi */
	.unavailable > :not(.actions):not(.off) {
		opacity: 0.55;
	}

	.actions {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-top: auto;
		padding-top: 0.5rem;
	}

	.actions form {
		margin: 0;
	}

	.actions button {
		padding: 0.25rem 0.7rem;
		font-size: 0.9rem;
	}
</style>
