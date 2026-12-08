<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import ViewSwitch from '#lib/components/ViewSwitch.svelte';
	import { isManager } from '#lib/utils/roles.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// solo i manager possono creare, rinumerare ed eliminare tavoli: i camerieri vedono solo i numeri
	let manager = $derived(isManager(data.user));

	// reset: false perché dopo il salvataggio il campo deve tenere il numero nuovo
	const keepValues: SubmitFunction = () => ({ update }) => update({ reset: false });

	// chiede conferma prima di eliminare
	const confirmDelete =
		(number: number): SubmitFunction =>
		({ cancel }) => {
			if (!confirm(`Delete table ${number}?`)) cancel();
		};
</script>

<h1>Tables</h1>

<!-- prima riga: nuovo tavolo a sinistra, scelta lista/griglia a destra -->
<div class="toolbar">
	{#if manager}
		<form class="row" method="POST" action="?/create" use:enhance>
			<label>New table number <input name="number" type="number" min="1" max="99" required /></label>
			<button>Add</button>
		</form>
	{/if}

	<ViewSwitch view={data.view} href={(view) => (view === 'list' ? '/tables?view=list' : '/tables')} />
</div>

{#if form?.message}<p role="alert">{form.message}</p>{/if}

{#if data.view === 'list'}
	<ul>
		{#each data.tables as table (table.id)}
			<li>
				{#if manager}
					<form method="POST" action="?/update" use:enhance={keepValues}>
						<input type="hidden" name="id" value={table.id} />
						<label>Table <input name="number" type="number" min="1" max="99" value={table.number} required /></label>
						<button>Save</button>
					</form>
					<form method="POST" action="?/delete" use:enhance={confirmDelete(table.number)}>
						<input type="hidden" name="id" value={table.id} />
						<button>Delete</button>
					</form>
				{:else}
					Table {table.number}
				{/if}
			</li>
		{:else}
			<li class="muted">No tables.</li>
		{/each}
	</ul>
{:else}
	<div class="tiles">
		{#each data.tables as table (table.id)}
			<div class="tile">
				<span class="tile-title">Table {table.number}</span>

				{#if manager}
					<form class="row" method="POST" action="?/update" use:enhance={keepValues}>
						<input type="hidden" name="id" value={table.id} />
						<input
							name="number"
							type="number"
							min="1"
							max="99"
							value={table.number}
							aria-label="New number for table {table.number}"
							required
						/>
						<button>Save</button>
					</form>

					<form method="POST" action="?/delete" use:enhance={confirmDelete(table.number)}>
						<input type="hidden" name="id" value={table.id} />
						<button>Delete</button>
					</form>
				{/if}
			</div>
		{:else}
			<p class="muted">No tables.</p>
		{/each}
	</div>
{/if}

<style>
	.tile form {
		margin: 0;
	}

	.tile .row {
		gap: 0.4rem;
		margin-top: 0.25rem;
	}

	/* nei riquadri i bottoni sono più piccoli */
	.tile button {
		padding: 0.25rem 0.7rem;
		font-size: 0.9rem;
	}

	/* i riquadri dei tavoli sono un po' più larghi, per stare dentro numero e Save */
	.tiles {
		grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
	}
</style>
