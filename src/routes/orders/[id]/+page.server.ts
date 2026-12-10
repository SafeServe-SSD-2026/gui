import { fail, redirect } from '@sveltejs/kit';
import { get, send } from '#lib/api/client.server.ts';
import type { Dish, Order, Table } from '#lib/dto/index.ts';
import { parseId } from '#lib/utils/id.ts';
import type { Actions, PageServerLoad } from './$types';

// /orders/5: chiede a Django l'ordine 5, i tavoli (per il numero) e i piatti (per i prezzi)
// se l'ordine non esiste, get lancia 404
export const load: PageServerLoad = async ({ params, locals }) => {
	const id = parseId(params.id);
	const [order, tables, dishes] = await Promise.all([
		get<Order>(`restaurant/orders/${id}/`, locals.token),
		get<Table[]>('restaurant/tables/', locals.token),
		get<Dish[]>('restaurant/dishes/', locals.token)
	]);

	const prices = new Map(dishes.map((dish) => [dish.id, dish.price]));

	return {
		order: {
			...order,
			items: order.items.map((item) => {
				const price = prices.get(item.dish) ?? 0;
				return { ...item, price, subtotal: price * item.quantity };
			})
		},
		tableNumber: tables.find((table) => table.id === order.table)?.number,
		dishes: dishes.filter((dish) => dish.available).sort((a, b) => a.name.localeCompare(b.name))
	};
};

// tutte le azioni sui piatti dell'ordine passano da restaurant/order-items/
export const actions = {
	// invia il carrello: il form contiene coppie dish/quantity, una per ogni riga del carrello
	// se un piatto è già nell'ordine, Django somma le quantità (massimo 50)
	addItems: async ({ params, request, locals }) => {
		const order = parseId(params.id);
		const form = await request.formData();
		const dishes = form.getAll('dish').map((value) => parseId(value));
		const quantities = form.getAll('quantity');
		if (dishes.length === 0 || dishes.length !== quantities.length) {
			return fail(400, { message: 'The cart is empty.', failed: [] });
		}

		const failed: { dish: number; message: string }[] = [];
		for (const [i, dish] of dishes.entries()) {
			const message = await send('restaurant/order-items/', {
				method: 'POST',
				token: locals.token,
				body: { order, dish, quantity: quantities[i] }
			});
			if (message) failed.push({ dish, message });
		}
		if (failed.length > 0) {
			const sent = dishes.length - failed.length;
			return fail(400, { message: `${sent} sent, ${failed.length} not added:`, failed });
		}
	},

	// cambia la quantità di una riga
	updateItem: async ({ request, locals }) => {
		const form = await request.formData();
		const item = parseId(form.get('item'));
		const message = await send(`restaurant/order-items/${item}/`, {
			method: 'PATCH',
			token: locals.token,
			body: { quantity: form.get('quantity') }
		});
		if (message) return fail(400, { message });
	},

	// toglie una riga dall'ordine
	removeItem: async ({ request, locals }) => {
		const form = await request.formData();
		const item = parseId(form.get('item'));
		const message = await send(`restaurant/order-items/${item}/`, { method: 'DELETE', token: locals.token });
		if (message) return fail(400, { message });
	},

	// cambia i coperti (da 1 a 30). Lo possono fare manager e camerieri
	updateSeats: async ({ params, request, locals }) => {
		const id = parseId(params.id);
		const form = await request.formData();
		const message = await send(`restaurant/orders/${id}/`, {
			method: 'PATCH',
			token: locals.token,
			body: { seats: form.get('seats') }
		});
		if (message) return fail(400, { message });
	},

	// elimina l'ordine (con le sue righe) e torna alla lista. Solo i manager: a un cameriere Django risponde 403
	delete: async ({ params, locals }) => {
		const id = parseId(params.id);
		const message = await send(`restaurant/orders/${id}/`, { method: 'DELETE', token: locals.token });
		if (message) return fail(400, { message });
		redirect(303, '/orders');
	}
} satisfies Actions;
