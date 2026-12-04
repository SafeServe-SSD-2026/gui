import { fail, redirect } from '@sveltejs/kit';
import { send } from '#lib/api/client.server.ts';
import { INVALID_PRICE, readDishForm } from '#lib/utils/dishForm.ts';
import type { Actions } from './$types';

export const actions = {
	default: async ({ request, locals }) => {
		const { values, body } = readDishForm(await request.formData());
		if (!body) return fail(400, { values, message: INVALID_PRICE });

		const message = await send('restaurant/dishes/', { method: 'POST', token: locals.token, body });
		// rimandiamo anche i valori, così l'utente non deve riscriverli
		if (message) return fail(400, { values, message });
		redirect(303, '/dishes');
	}
} satisfies Actions;