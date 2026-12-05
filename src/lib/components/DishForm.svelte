<script lang="ts">
	import { enhance } from '$app/forms';
	import { categories } from '#lib/utils/categories.ts';
	import type { DishFormValues } from '#lib/utils/dishForm.ts';

	let { values, message }: { values: DishFormValues; message?: string } = $props();
</script>

<form method="POST" use:enhance>
	{#if message}<p role="alert">{message}</p>{/if}

	<p><label>Name <input name="name" value={values.name} minlength="3" maxlength="50" required /></label></p>
	<p>
		<label>
			Category
			<select name="category" value={values.category} required>
				{#each Object.entries(categories) as [code, label] (code)}
					<option value={code}>{label}</option>
				{/each}
			</select>
		</label>
	</p>
	<p>
		<label>
			Price in euros
			<input name="price" value={values.price} inputmode="decimal" placeholder="12,50" required />
		</label>
	</p>
	<p><label><input type="checkbox" name="available" checked={values.available} /> Available</label></p>

	<button>Save</button>
	<a href="/dishes">Cancel</a>
</form>