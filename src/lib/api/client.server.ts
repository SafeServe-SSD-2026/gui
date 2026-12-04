import { error } from '@sveltejs/kit';

const BACKEND_URL = 'http://127.0.0.1:8000';



// L'idea è: il browser parla con il server SvelteKit (5173) e viceversa (tramite cookie)
// e il server SvelteKit parla con il backend (tramite token), e quindi non può essere rubato da un attaccante poichè il javascript della pagina non puo leggerlo.
// chi ha accesso al mio computer pul vederlo negli strumenti di sviluppo, ma siamo protetti dal furto tramite XSS
// i file con .server nel nome girano solo sul server SvelteKit e non arrivano mai al browser.


// questo metodo costruisce la richiesta HTTP: URL, metodo, corpo in JSON e token se c'è
// se Django è spento o non risponde entro 10 secondi, lancia un errore 503
export async function request(
	path: string,
	options: { method?: string; token?: string; body?: unknown } = {}
): Promise<Response> {
	const headers: Record<string, string> = { Accept: 'application/json' };
	if (options.token) headers.Authorization = `Token ${options.token}`;
	if (options.body !== undefined) headers['Content-Type'] = 'application/json';

	try {
		return await fetch(`${BACKEND_URL}/api/v1/${path}`, {
			method: options.method ?? 'GET',
			headers,
			body: options.body === undefined ? undefined : JSON.stringify(options.body),
			signal: AbortSignal.timeout(10_000)
		});
	} catch {
		error(503, 'Il backend non risponde. È acceso?');
	}
}


// richiesta GET al backend. Se django nega l'accesso, lancia un errore 403. Se il backend risponde con un errore, lancia un errore 502. Altrimenti ritorna il JSON della risposta.
export async function get<T>(path: string, token?: string): Promise<T> {
	const response = await request(path, { token });
	if (response.status === 401 || response.status === 403) {
		error(403, 'Non hai i permessi, oppure la sessione è scaduta.');
	}
	if (!response.ok) error(502, 'Il backend ha risposto con un errore.');
	return response.json();
}