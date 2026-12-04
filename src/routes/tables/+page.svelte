<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<h1>Tables</h1>

{#if form?.message}<p role="alert">{form.message}</p>{/if}

<form method="POST" action="?/create" use:enhance>
	<label>New table number <input name="number" type="number" min="1" max="99" required /></label>
	<button>Add</button>
</form>

<ul>
	{#each data.tables as table (table.id)}
		<li>
			<!-- reset: false perché dopo il salvataggio il campo deve tenere il numero nuovo -->
			<form
				method="POST"
				action="?/update"
				use:enhance={() =>
					({ update }) =>
						update({ reset: false })}
			>
				<input type="hidden" name="id" value={table.id} />
				<label>Table <input name="number" type="number" min="1" max="99" value={table.number} required /></label>
				<button>Save</button>
			</form>
			<form
				method="POST"
				action="?/delete"
				use:enhance={({ cancel }) => {
					if (!confirm(`Delete table ${table.number}?`)) cancel();
				}}
			>
				<input type="hidden" name="id" value={table.id} />
				<button>Delete</button>
			</form>
		</li>
	{:else}
		<li>No tables.</li>
	{/each}
</ul>

<style>
	li form {
		display: inline;
	}
</style>