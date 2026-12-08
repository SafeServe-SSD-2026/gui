import { fail } from '@sveltejs/kit';
import { get, send } from '#lib/api/client.server.ts';
import type { Table } from '#lib/dto/index.ts';
import { parseId } from '#lib/utils/id.ts';
import { readView } from '#lib/utils/view.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const tables = await get<Table[]>('restaurant/tables/', locals.token);
	return {
		view: readView(url), // riquadri di default, ?view=list → la lista
		tables: tables.sort((a, b) => a.number - b.number)
	};
};

//in base al tipo di action fa una richiesta diversa (tutte arrivano a send che poi chiama la generica request che costruisce la richiesta HTTP e la invia al backend)
export const actions = {
	create: async ({ request, locals }) => {
		const form = await request.formData();
		const message = await send('restaurant/tables/', {
			method: 'POST',
			token: locals.token,
			body: { number: form.get('number') }
		});
		if (message) return fail(400, { message });
	},

	update: async ({ request, locals }) => {
		const form = await request.formData();
		const id = parseId(form.get('id'));
		const message = await send(`restaurant/tables/${id}/`, {
			method: 'PATCH',
			token: locals.token,
			body: { number: form.get('number') }
		});
		if (message) return fail(400, { message });
	},

	delete: async ({ request, locals }) => {
		const form = await request.formData();
		const id = parseId(form.get('id'));
		const message = await send(`restaurant/tables/${id}/`, { method: 'DELETE', token: locals.token });
		if (message) return fail(400, { message });
	}
} satisfies Actions;