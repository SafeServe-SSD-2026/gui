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
		error(503, 'The backend is not responding. Is it running?');
	}
}


// richiesta GET al backend. Se django nega l'accesso, lancia un errore 403. Se il backend risponde con un errore, lancia un errore 502. Altrimenti ritorna il JSON della risposta.
export async function get<T>(path: string, token?: string): Promise<T> {
	const response = await request(path, { token });
	if (response.status === 401 || response.status === 403) {
		error(403, 'You do not have permission, or your session has expired.');
	}
	if (response.status===404) error(404,'Item not found.')
	if (!response.ok) error(502, 'The backend returned an error.');
	return response.json();
}



// invia una modifica al backend (POST, PATCH, DELETE).
// Restituisce null se è andata bene, altrimenti il messaggio di errore da mostrare
export async function send(
	path: string,
	options: { method: string; token?: string; body?: unknown }
): Promise<string | null> {
	const response = await request(path, options);
	// se è andata bene restituisce null altrimenti serializza l'errore
	if (response.ok) return null;

	if (response.status === 401 || response.status === 403) {
		return 'You do not have permission to do this, or your session has expired.';
	}
	if (response.status === 404) return 'This item no longer exists.';
	if (response.status === 400) return readErrors(await response.json().catch(() => null));
	return 'The backend returned an error.';
}

// Django risponde agli errori 400 con { campo: ["messaggio", ...] }: li unisce in una frase
function readErrors(data: unknown): string {
	if (typeof data !== 'object' || data === null) return 'Invalid data.';
	const sentence = Object.entries(data)
		.map(([field, messages]) => {
			const text = [messages].flat().join(' ');
			return field === 'detail' || field === 'non_field_errors' ? text : `${field}: ${text}`;
		})
		.join(' ');
	return sentence || 'Invalid data.';
}