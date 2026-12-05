<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<h1>Log in</h1>

<form method="POST" use:enhance>
	<label>Username <input name="username" value={form?.username ?? ''} required /></label>
	<label>Password <input name="password" type="password" required /></label>
	{#if form?.message}<p role="alert">{form.message}</p>{/if}
	<button>Log in</button>
</form>