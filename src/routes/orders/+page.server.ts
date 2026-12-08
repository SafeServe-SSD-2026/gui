import { fail } from '@sveltejs/kit';
import { get, send } from '#lib/api/client.server.ts';
import type { Order, Table } from '#lib/dto/index.ts';
import { parseId } from '#lib/utils/id.ts';
import { readView } from '#lib/utils/view.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const [orders, tables] = await Promise.all([
		get<Order[]>('restaurant/orders/', locals.token),
		get<Table[]>('restaurant/tables/', locals.token)
	]);

	// Django in order.table mette l'id del tavolo, non il numero: lo cerchiamo noi
	const numbers = new Map(tables.map((table) => [table.id, table.number]));

	return {
		view: readView(url), // riquadri di default, ?view=list → la lista
		orders: orders
			.map((order) => ({ ...order, tableNumber: numbers.get(order.table) }))
			.sort((a, b) => (a.tableNumber ?? 0) - (b.tableNumber ?? 0)),
		// i tavoli che non hanno ancora un ordine, in ordine di numero
		freeTables: tables
			.filter((table) => !orders.some((order) => order.table === table.id))
			.sort((a, b) => a.number - b.number)
	};
};

export const actions = {
	// apre un ordine: tavolo (id) e coperti. Se va bene SvelteKit riesegue load e la lista si aggiorna
	create: async ({ request, locals }) => {
		const form = await request.formData();
		const message = await send('restaurant/orders/', {
			method: 'POST',
			token: locals.token,
			body: { table: parseId(form.get('table')), seats: form.get('seats') }
		});
		if (message) return fail(400, { message });
	}
} satisfies Actions;
