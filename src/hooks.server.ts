import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';


// questo metodo viene eseguita ad ogni richiesta HTTP verso il server SvelteKit
// Legge il cookie token, e lo mette in event.locals, dove le altre funzioni del server possono usarlo.
// Se il token manca, ti manda al login
// Controlla solo che il token ci sia. Se è valido e cosa ti permette di fare lo decide Django
export const handle: Handle = async ({ event, resolve }) => {
	// locals è un oggetto in cui il server tiene delle informazioni della richiesta in corso
	// con app.d.ts dici, ci può essere un token, e se c'è è una stringa
	event.locals.token = event.cookies.get('token');

	if (!event.locals.token && event.url.pathname !== '/login') {
		redirect(303, '/login');
	}
	return resolve(event);
};