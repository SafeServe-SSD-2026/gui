import { fail, redirect } from '@sveltejs/kit';
import { get, send } from '#lib/api/client.server.ts';
import type { Dish } from '#lib/dto/index.ts';
import { INVALID_PRICE, readDishForm } from '#lib/utils/dishForm.ts';
import { parseId } from '#lib/utils/id.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	return { dish: await get<Dish>(`restaurant/dishes/${parseId(params.id)}/`, locals.token) };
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