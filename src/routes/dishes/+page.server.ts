import { fail } from '@sveltejs/kit';
import { get, send } from '#lib/api/client.server.ts';
import type { Dish } from '#lib/dto/index.ts';
import { isCategory } from '#lib/utils/categories.ts';
import { parseId } from '#lib/utils/id.ts';
import { readView } from '#lib/utils/view.ts';
import type { Actions, PageServerLoad } from './$types';


// quando apri /dishes, handle recupera il token. SvelteKit esegue load che chiama Django
// fa una get dei piatti e passa il token a get, che lo mette nell'header Authorization. Django risponde con la lista dei piatti
// <Dish[]> dice a TypeScript che forma hanno i dati usando i tipi di dto/index.ts. Aiuta mentre scrivi il codice ma non controlla davvero la risposta di django
export const load: PageServerLoad = async ({ locals, url }) => {
	const dishes = await get<Dish[]>('restaurant/dishes/', locals.token);

	const param = url.searchParams.get('category');
	const category = isCategory(param) ? param : null;

	return {
		category,
		view: readView(url),
		dishes: category ? dishes.filter((dish) => dish.category === category) : dishes
	};
};

export const actions = {
	delete: async ({ request, locals }) => {
		const form = await request.formData();
		const id = parseId(form.get('id'));

		const message = await send(`restaurant/dishes/${id}/`, { method: 'DELETE', token: locals.token });
		if (message) return fail(400, { message });
	}
} satisfies Actions;
