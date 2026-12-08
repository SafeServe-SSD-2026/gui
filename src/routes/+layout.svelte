<script lang="ts">
	import { page } from '$app/state';
	import { browserStorage, clearAllCarts } from '#lib/utils/cartStorage.ts';
	import type { LayoutProps } from './$types';
	import './layout.css';

	let { data, children }: LayoutProps = $props();

	const links = [
		{ href: '/dishes', label: 'Dishes' },
		{ href: '/tables', label: 'Tables' },
		{ href: '/orders', label: 'Orders' }
	];

	// la sezione è attiva anche nelle sue sottopagine: /orders/5 evidenzia Orders, /dishes/new evidenzia Dishes
	function isActive(href: string) {
		return page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
	}
</script>

{#if data.loggedIn}
	<nav class="topbar">
		{#each links as link (link.href)}
			<a href={link.href} aria-current={isActive(link.href) ? 'page' : undefined}>{link.label}</a>
		{/each}
		<!-- a destra: chi sei, con il ruolo, e il Log out -->
		<div class="account">
			{#if data.user}
				<span class="user">
					{data.user.username}
					{#if data.user.role}
						<span class="role role-{data.user.role}">{data.user.role === 'manager' ? 'Manager' : 'Waiter'}</span>
					{/if}
				</span>
			{/if}
			<!-- al logout si svuotano i carrelli non ancora inviati salvati nel browser, così chi usa
			     lo stesso dispositivo dopo non li ritrova. Gli ordini già inviati a Django restano -->
			<form method="POST" action="/logout" onsubmit={() => clearAllCarts(browserStorage())}>
				<button>Log out</button>
			</form>
		</div>
	</nav>
{/if}

<main>
	{@render children()}
</main>
