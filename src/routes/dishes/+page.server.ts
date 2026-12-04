import { get } from '#lib/api/client.server.ts';
import type { Dish } from '#lib/dto/index.ts';
import type { PageServerLoad } from './$types';


// quando apri /dishes, handle recupera il token. SvelteKit esegue load che chiama Django
// fa una get dei piatti e passa il token a get, che lo mette nell'header Authorization. Django risponde con la lista dei piatti
// <Dish[]> dice a TypeScript che forma hanno i dati usando i tipi di dto/index.ts. Aiuta mentre scrivi il codice ma non controlla davvero la risposta di django
export const load: PageServerLoad = async ({ locals }) => {
	return { dishes: await get<Dish[]>('restaurant/dishes/', locals.token) };
};