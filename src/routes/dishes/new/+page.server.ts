import { fail, redirect } from '@sveltejs/kit';
import { send } from '#lib/api/client.server.ts';
import { INVALID_PRICE, readDishForm } from '#lib/utils/dishForm.ts';
import { requireManager } from '#lib/utils/roles.ts';
import type { Actions, PageServerLoad } from './$types';

// pagina riservata ai manager: un cameriere che apre /dishes/new riceve 403
export const load: PageServerLoad = async ({ parent }) => {
	await requireManager(parent);
};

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