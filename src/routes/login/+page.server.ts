import { fail, redirect } from '@sveltejs/kit';
import { request } from '#lib/api/client.server.ts';
import type { Actions } from './$types';

// premi entra e il browser invia il form a SvelteKit
// la action prende username e password dal form e effettua una post al backend
// se sono sbagliati manda 400 con un messaggio di errore, se il backend non risponde manda 502 con un messaggio di errore
// se sono giusti Django risponde con un token, che viene salvato in un cookie httpOnly e il browser viene reindirizzato alla pagina /dishes
// il cookie è httpOnly, quindi non può essere letto da JavaScript, e ha sameSite=lax, quindi viene inviato solo per richieste dello stesso sito. cosi uno script malevolo (XSS) non può rubare il token.
export const actions = {
	default: async (event) => {
		const form = await event.request.formData();
		const username = String(form.get('username') ?? '');
		const password = String(form.get('password') ?? '');

		const response = await request('auth/login/', {
			method: 'POST',
			body: { username, password }
		});
		if (response.status === 400) {
			return fail(400, { username, message: 'Incorrect username or password.' });
		}
		if (!response.ok) {
			return fail(502, { username, message: 'Backend error, please try again.' });
		}

		const { key } = await response.json();
		event.cookies.set('token', key, { path: '/', httpOnly: true, sameSite: 'lax' });
		redirect(303, '/dishes');
	}
} satisfies Actions;