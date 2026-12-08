<script lang="ts">
	import { enhance } from '$app/forms';
	import ViewSwitch from '#lib/components/ViewSwitch.svelte';
	import { formatPrice } from '#lib/utils/price.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<h1>Orders</h1>

<!-- prima riga: "Open order" a sinistra, scelta lista/griglia a destra -->
<div class="toolbar">
	{#if data.freeTables.length > 0}
		<!-- apre un ordine: nella select il value è l'id del tavolo, il testo è il numero -->
		<form class="row" method="POST" action="?/create" use:enhance>
			<label>
				Table
				<select name="table" required>
					{#each data.freeTables as table (table.id)}
						<option value={table.id}>{table.number}</option>
					{/each}
				</select>
			</label>
			<label>Seats <input name="seats" type="number" min="1" max="30" value="2" required /></label>
			<button>Open order</button>
		</form>
	{:else}
		<p class="muted">All tables have an order. Add a table in <a href="/tables">Tables</a>.</p>
	{/if}

	<ViewSwitch view={data.view} href={(view) => (view === 'list' ? '/orders?view=list' : '/orders')} />
</div>

{#if form?.message}<p role="alert">{form.message}</p>{/if}

{#if data.view === 'list'}
	<ul>
		{#each data.orders as order (order.id)}
			<li>
				<a class="name" href="/orders/{order.id}">Table {order.tableNumber}</a>
				<span class="muted">{order.seats} seats · {order.items.length} dishes</span>
				<strong>{formatPrice(order.total)}</strong>
			</li>
		{:else}
			<li class="muted">No orders.</li>
		{/each}
	</ul>
{:else}
	<!-- ogni riquadro è un link al dettaglio dell'ordine -->
	<div class="tiles">
		{#each data.orders as order (order.id)}
			<a class="tile" href="/orders/{order.id}">
				<span class="tile-title">Table {order.tableNumber}</span>
				<span class="muted">{order.seats} seats · {order.items.length} dishes</span>
				<strong class="total">{formatPrice(order.total)}</strong>
			</a>
		{:else}
			<p class="muted">No orders.</p>
		{/each}
	</div>
{/if}

<style>
	.toolbar p {
		margin: 0;
	}

	/* lista: il tavolo occupa lo spazio libero, il resto va a destra */
	.name {
		flex: 1;
	}

	/* griglia: il totale in fondo al riquadro, più grande */
	.total {
		margin-top: auto;
		padding-top: 0.5rem;
		font-size: 1.15rem;
	}
</style>
