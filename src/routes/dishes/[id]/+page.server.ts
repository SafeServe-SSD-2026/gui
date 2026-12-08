import { fail, redirect } from '@sveltejs/kit';
import { get, send } from '#lib/api/client.server.ts';
import type { Dish } from '#lib/dto/index.ts';
import { INVALID_PRICE, readDishForm } from '#lib/utils/dishForm.ts';
import { parseId } from '#lib/utils/id.ts';
import { requireManager } from '#lib/utils/roles.ts';
import type { Actions, PageServerLoad } from './$types';

// pagina riservata ai manager: un cameriere che apre /dishes/3 riceve 403
export const load: PageServerLoad = async ({ params, locals, parent }) => {
	const id = parseId(params.id);
	await requireManager(parent);
	return { dish: await get<Dish>(`restaurant/dishes/${id}/`, locals.token) };
};

export const actions = {
	default: async ({ params, request, locals }) => {
		const id = parseId(params.id);
		const { values, body } = readDishForm(await request.formData());
		if (!body) return fail(400, { values, message: INVALID_PRICE });

		const message = await send(`restaurant/dishes/${id}/`, { method: 'PATCH', token: locals.token, body });
		if (message) return fail(400, { values, message });
		redirect(303, '/dishes');
	}
} satisfies Actions;