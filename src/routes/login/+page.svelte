<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<div class="card centered login">
	<h1>Log in</h1>

	<form class="stack" method="POST" use:enhance>
		<label>Username <input name="username" value={form?.username ?? ''} autocomplete="username" required /></label>
		<label>Password <input name="password" type="password" autocomplete="current-password" required /></label>
		{#if form?.message}<p role="alert">{form.message}</p>{/if}
		<button>Log in</button>
	</form>
</div>

<style>
	.login {
		width: 100%;
		max-width: 22rem;
	}

	h1 {
		text-align: center;
	}

	form {
		margin: 0;
	}

	button {
		width: 100%;
		margin-top: 0.5rem;
	}
</style>
