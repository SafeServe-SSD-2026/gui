<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance, type SubmitFunction } from '$app/forms';
	import type { Category } from '#lib/dto/index.ts';
	import { browserStorage, loadCart, saveCart, type CartLine } from '#lib/utils/cartStorage.ts';
	import { categories } from '#lib/utils/categories.ts';
	import { formatPrice } from '#lib/utils/price.ts';
	import { isManager } from '#lib/utils/roles.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// bottone per eliminare ordini visibile solo ai manager
	let manager = $derived(isManager(data.user));

	// categoria scelta nelle schede
	let selected = $state<Category | 'ALL'>('ALL');

	// le sezioni del menu da mostrare: tutte, oppure solo quella scelta. Le categorie vuote non compaiono
	let sections = $derived(
		(Object.keys(categories) as Category[])
			.filter((code) => selected === 'ALL' || selected === code)
			.map((code) => ({ code, dishes: data.dishes.filter((dish) => dish.category === code) }))
			.filter((section) => section.dishes.length > 0)
	);

	// ---------- carrello ----------
	let carts = $state<Record<number, CartLine[]>>({});
	let cart = $derived(carts[data.order.id] ?? []);

	// i piatti per id, per mostrare nome e prezzo delle righe del carrello
	let dishById = $derived(new Map(data.dishes.map((dish) => [dish.id, dish])));

	// quanti ne ha già l'ordine salvato, per non superare il massimo di 50 per piatto
	let saved = $derived(new Map(data.order.items.map((item) => [item.dish, item.quantity])));
	const MAX = 50;
	const room = (dish: number) => MAX - (saved.get(dish) ?? 0);
	const inCart = (dish: number) => cart.find((line) => line.dish === dish)?.quantity ?? 0;

	let cartTotal = $derived(
		cart.reduce((sum, line) => sum + (dishById.get(line.dish)?.price ?? 0) * line.quantity, 0)
	);
	let cartCount = $derived(cart.reduce((sum, line) => sum + line.quantity, 0));

	function setCart(lines: CartLine[]) {
		carts[data.order.id] = lines;
	}

	// quando apri un ordine, recupera il suo carrello salvato nel browser (se c'è)
	// gira solo nel browser: sul server localStorage non esiste. Scarta i piatti non più ordinabili
	$effect(() => {
		const order = data.order.id;
		untrack(() => {
			if (order in carts) return;
			carts[order] = loadCart(browserStorage(), order, (dish) => (dishById.has(dish) ? room(dish) : 0));
		});
	});

	// a ogni modifica salva il carrello nel browser, così resta anche se ricarichi la pagina
	$effect(() => {
		const order = data.order.id;
		const lines = carts[order];
		if (lines !== undefined) saveCart(browserStorage(), order, lines);
	});

	// porta la quantità di un piatto nel carrello a "quantity" (0 = toglilo), senza superare il massimo
	function setQuantity(dish: number, quantity: number) {
		const capped = Math.min(quantity, room(dish));
		if (capped <= 0) return setCart(cart.filter((line) => line.dish !== dish));
		const exists = cart.some((line) => line.dish === dish);
		setCart(
			exists
				? cart.map((line) => (line.dish === dish ? { dish, quantity: capped } : line))
				: [...cart, { dish, quantity: capped }]
		);
	}

	// invio del carrello: se va tutto bene si svuota, se Django rifiuta qualche riga restano solo quelle
	const sendCart: SubmitFunction = () => {
		const order = data.order.id;
		return async ({ result, update }) => {
			if (result.type === 'success') carts[order] = [];
			if (result.type === 'failure') {
				const failed = (result.data?.failed ?? []) as { dish: number }[];
				carts[order] = (carts[order] ?? []).filter((line) => failed.some((f) => f.dish === line.dish));
			}
			await update({ reset: false });
		};
	};

	// dopo l'invio i campi nascosti devono tenere i valori nuovi, non tornare a quelli iniziali
	const keepValues: SubmitFunction = () => ({ update }) => update({ reset: false });
</script>

<div class="order-page">
	<p><a href="/orders">← Orders</a></p>

	<h1>Table {data.tableNumber}</h1>

	<!-- coperti con − / + (da 1 a 30) -->
	<div class="seats">
		<span class="muted">Seats</span>
		<form method="POST" action="?/updateSeats" use:enhance={keepValues}>
			<input type="hidden" name="seats" value={data.order.seats - 1} />
			<button class="step" aria-label="One seat less" disabled={data.order.seats <= 1}>−</button>
		</form>
		<span class="qty">{data.order.seats}</span>
		<form method="POST" action="?/updateSeats" use:enhance={keepValues}>
			<input type="hidden" name="seats" value={data.order.seats + 1} />
			<button class="step" aria-label="One seat more" disabled={data.order.seats >= 30}>+</button>
		</form>
	</div>

	{#if form?.message}
		<div role="alert">
			{form.message}
			{#if 'failed' in form && form.failed?.length}
				<ul class="failed">
					{#each form.failed as line (line.dish)}
						<li>{dishById.get(line.dish)?.name ?? `Dish ${line.dish}`}: {line.message}</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}

	<div class="columns">
		<!-- MENU: clic su un piatto = uno in più nel carrello (non ancora nell'ordine) -->
		<section class="menu" aria-label="Menu">
			<div class="pills" role="group" aria-label="Category">
				<button type="button" aria-pressed={selected === 'ALL'} onclick={() => (selected = 'ALL')}>All</button>
				{#each Object.entries(categories) as [code, label] (code)}
					<button type="button" aria-pressed={selected === code} onclick={() => (selected = code as Category)}
						>{label}</button
					>
				{/each}
			</div>

			{#each sections as section (section.code)}
				<h2 class="section-title">{categories[section.code]}</h2>
				<div class="tiles">
					{#each section.dishes as dish (dish.id)}
						<button
							type="button"
							class="tile"
							aria-label="Add one {dish.name} to the cart"
							disabled={inCart(dish.id) >= room(dish.id)}
							onclick={() => setQuantity(dish.id, inCart(dish.id) + 1)}
						>
							<span class="tile-title">{dish.name}</span>
							<span class="muted">{formatPrice(dish.price)}</span>
							{#if inCart(dish.id) > 0}<span class="badge">+{inCart(dish.id)}</span>{/if}
						</button>
					{/each}
				</div>
			{:else}
				<p class="muted">No dishes available. Add or enable one in <a href="/dishes">Dishes</a>.</p>
			{/each}
		</section>

		<aside>
			<!-- CARRELLO: righe non ancora salvate. "Send to order" le aggiunge all'ordine -->
			<section class="cart card" aria-label="New items">
				<h2 class="section-title">New items</h2>
				<ul>
					{#each cart as line (line.dish)}
						{@const dish = dishById.get(line.dish)}
						<li>
							<span class="name">
								{dish?.name ?? `Dish ${line.dish}`}
								<small class="muted">{formatPrice(dish?.price ?? 0)}</small>
							</span>
							<span class="stepper">
								<button
									type="button"
									class="step"
									aria-label="One less {dish?.name}"
									onclick={() => setQuantity(line.dish, line.quantity - 1)}>−</button
								>
								<span class="qty">{line.quantity}</span>
								<button
									type="button"
									class="step"
									aria-label="One more {dish?.name}"
									disabled={line.quantity >= room(line.dish)}
									onclick={() => setQuantity(line.dish, line.quantity + 1)}>+</button
								>
							</span>
							<strong class="subtotal">{formatPrice((dish?.price ?? 0) * line.quantity)}</strong>
							<button
								type="button"
								class="step remove"
								aria-label="Remove {dish?.name} from the cart"
								onclick={() => setQuantity(line.dish, 0)}>✕</button
							>
						</li>
					{:else}
						<li class="muted">Tap the dishes in the menu to add them here.</li>
					{/each}
				</ul>

				{#if cart.length > 0}
					<p class="total">Subtotal <strong>{formatPrice(cartTotal)}</strong></p>

					<!-- il carrello va al server come coppie dish/quantity, una per riga -->
					<form class="cart-actions" method="POST" action="?/addItems" use:enhance={sendCart}>
						{#each cart as line (line.dish)}
							<input type="hidden" name="dish" value={line.dish} />
							<input type="hidden" name="quantity" value={line.quantity} />
						{/each}
						<button type="button" class="clear" onclick={() => setCart([])}>Clear</button>
						<button class="send">Send to order ({cartCount})</button>
					</form>
				{/if}
			</section>

			<!-- ORDINE: le righe già salvate in Django, con − / +, rimozione e totale -->
			<section class="order card" aria-label="Order">
				<h2 class="section-title">Order</h2>
				<ul>
					{#each data.order.items as item (item.id)}
						<li>
							<span class="name">
								{item.dish_name}
								<small class="muted">{formatPrice(item.price)}</small>
							</span>

							<span class="stepper">
								<!-- quantità 0 = Django toglie la riga -->
								<form method="POST" action="?/updateItem" use:enhance={keepValues}>
									<input type="hidden" name="item" value={item.id} />
									<input type="hidden" name="quantity" value={item.quantity - 1} />
									<button class="step" aria-label="One less {item.dish_name}">−</button>
								</form>
								<span class="qty">{item.quantity}</span>
								<form method="POST" action="?/updateItem" use:enhance={keepValues}>
									<input type="hidden" name="item" value={item.id} />
									<input type="hidden" name="quantity" value={item.quantity + 1} />
									<button
										class="step"
										aria-label="One more {item.dish_name}"
										disabled={item.quantity + inCart(item.dish) >= MAX}>+</button
									>
								</form>
							</span>

							<strong class="subtotal">{formatPrice(item.subtotal)}</strong>

							<form method="POST" action="?/removeItem" use:enhance>
								<input type="hidden" name="item" value={item.id} />
								<button class="remove" aria-label="Remove {item.dish_name}">✕</button>
							</form>
						</li>
					{:else}
						<li class="muted">Nothing ordered yet.</li>
					{/each}
				</ul>

				<p class="total">Total <strong>{formatPrice(data.order.total)}</strong></p>

				<!-- elimina l'ordine: chiede conferma. Solo i manager -->
				{#if manager}
					<form
						class="delete-order"
						method="POST"
						action="?/delete"
						use:enhance={({ cancel }) => {
							if (!confirm(`Delete the order of table ${data.tableNumber}?`)) return cancel();
							const order = data.order.id;
							return async ({ result, update }) => {
								// ordine eliminato: il suo carrello salvato non serve più
								if (result.type === 'redirect') saveCart(browserStorage(), order, []);
								await update();
							};
						}}
					>
						<button>Delete order</button>
					</form>
				{/if}
			</section>
		</aside>
	</div>
</div>

<style>
	/* questa pagina ha due colonne: il main del layout diventa più largo */
	:global(main:has(.order-page)) {
		max-width: 72rem;
	}

	.seats {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		margin-bottom: 1rem;
	}

	.seats form {
		margin: 0;
	}

	/* elenco dei piatti rifiutati, dentro il riquadro rosso */
	.failed {
		margin: 0.5rem 0 0;
		border: none;
	}

	.failed li,
	.failed li:hover {
		padding: 0.15rem 0;
		background: none;
		border: none;
	}

	.columns {
		display: grid;
		gap: 1.5rem;
	}

	/* su telefono carrello e ordine stanno sopra il menu, così si vede subito cosa stai aggiungendo */
	aside {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
		order: -1;
	}

	@media (min-width: 900px) {
		.columns {
			grid-template-columns: 1.6fr 1fr;
			align-items: start;
		}

		/* su schermo largo: menu a sinistra, carrello e ordine a destra, sempre visibili mentre scorri */
		aside {
			order: 0;
			position: sticky;
			top: 4.5rem;
			max-height: calc(100vh - 5.5rem);
			overflow-y: auto;
		}
	}

	/* quanti ne hai messi nel carrello */
	.badge {
		position: absolute;
		top: -0.5rem;
		right: -0.5rem;
		min-width: 1.6rem;
		padding: 0.1rem 0.45rem;
		color: #fff;
		background: var(--accent);
		border-radius: 999px;
		font-size: 0.85rem;
		font-weight: 700;
		text-align: center;
	}

	.tile:disabled {
		opacity: 0.5;
	}

	/* ---------- carrello e ordine ---------- */
	.cart,
	.order {
		padding: 1.25rem;
	}

	.cart {
		border: 2px dashed var(--accent);
	}

	.cart .section-title,
	.order .section-title {
		margin-top: 0;
	}

	.cart li,
	.order li {
		gap: 0.6rem;
		padding: 0.6rem 0.75rem;
	}

	.name {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 7rem;
	}

	.stepper {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}

	.qty {
		min-width: 1.5rem;
		font-weight: 600;
		text-align: center;
	}

	.step,
	.remove {
		width: 2rem;
		height: 2rem;
		padding: 0;
		border-radius: 999px;
		line-height: 1;
	}

	.step {
		color: var(--text);
		background: var(--surface-2);
		border: 1px solid var(--border);
	}

	.step:hover {
		background: var(--accent-soft);
	}

	.cart .remove {
		color: var(--danger);
	}

	.subtotal {
		min-width: 4.5rem;
		text-align: right;
	}

	.total {
		display: flex;
		justify-content: space-between;
		margin: 1rem 0 0;
		padding: 0 0.25rem;
		font-size: 1.2rem;
	}

	.cart-actions {
		display: flex;
		gap: 0.5rem;
		margin: 1rem 0 0;
	}

	.clear {
		color: var(--text-muted);
		background: transparent;
		border-color: var(--border);
	}

	.clear:hover {
		color: var(--text);
		background: var(--surface-2);
	}

	.send {
		flex: 1;
	}

	.delete-order {
		margin: 1.25rem 0 0;
	}

	.delete-order button {
		width: 100%;
	}
</style>
