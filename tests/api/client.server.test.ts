import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { get, request, send } from '#lib/api/client.server.ts';

// fetch finta: i test non chiamano mai Django davvero
const fetchMock = vi.fn<typeof fetch>();

// prima di ogni test, sostituisco la fetch globale con quella finta
beforeEach(() => {
	vi.stubGlobal('fetch', fetchMock);
});

// dopo ogni test, ripristino la fetch globale originale e resetto la fetch finta
afterEach(() => {
	fetchMock.mockReset();
	vi.unstubAllGlobals();
});

// decide cosa risponde il finto Django
function djangoReplies(status: number, data?: unknown) {
	fetchMock.mockResolvedValue(new Response(data === undefined ? null : JSON.stringify(data), { status }));
}

describe('request', () => {
	// fa finta che chiedo i piatti senza token ne dati
	// verifica che parta una GET all'indirizzo giusto, senza token e senza body
	test('sends a GET without token or body by default', async () => {
		djangoReplies(200, []);

		// chiamo request solo con il percorso, poi guardo con cosa è stata chiamata fetch
		await request('restaurant/dishes/');

		const [url, options] = fetchMock.mock.calls[0];
		// l'indirizzo è completo
		expect(url).toBe('http://127.0.0.1:8000/api/v1/restaurant/dishes/');
		// deve essere una get senza token e senza body, ma con l'header per accettare JSON
		expect(options).toMatchObject({ method: 'GET', headers: { Accept: 'application/json' } });
		expect(options?.headers).not.toHaveProperty('Authorization');
		// non ci sono dati
		expect(options?.body).toBeUndefined();
	});

	// fa finta che creo il tavolo 5 con il token abc
	// verifica che parta una post con token e quei dati
	test('sends method, token and JSON body', async () => {
		djangoReplies(201, {});
		await request('restaurant/tables/', { method: 'POST', token: 'abc', body: { number: 5 } });

		expect(fetchMock.mock.calls[0][1]).toMatchObject({
			method: 'POST',
			headers: { Authorization: 'Token abc', 'Content-Type': 'application/json' },
			body: '{"number":5}'
		});
	});

	// fa finta che django sia spento
	// verifica che torni un errore 503
	test('throws a 503 when the backend is down', async () => {
		// fai fallire la chiamata
		fetchMock.mockRejectedValue(new TypeError('fetch failed'));
		// request deve lanciare un errore con status 503
		await expect(request('restaurant/dishes/')).rejects.toMatchObject({ status: 503 });
	});
});

describe('get', () => {
	// fa finta che django risponda con un tavolo
	// verifica che mi torni quel tavolo e che il token parta
	test('returns the JSON and sends the token', async () => {
		djangoReplies(200, [{ id: 1, number: 5 }]);

		expect(await get('restaurant/tables/', 'abc')).toEqual([{ id: 1, number: 5 }]);
		expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({ Authorization: 'Token abc' });
	});

	// risposta di Django → errore mostrato dalla GUI
	test.each([
		[401, 403],
		[403, 403],
		[404, 404],
		[500, 502]
	])('turns a %i into a %i error page', async (django, gui) => {
		djangoReplies(django, {});
		await expect(get('restaurant/tables/')).rejects.toMatchObject({ status: gui });
	});
});


describe('send', () => {
	// fa finta che l'eliminazione riesca (204)
	// verifica che torni NULL e che parta una DELETE
	test('returns null on success', async () => {
		djangoReplies(204);

		expect(await send('restaurant/tables/5/', { method: 'DELETE', token: 'abc' })).toBeNull();
		expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'DELETE' });
	});

	test.each([
		[401, 'You do not have permission to do this, or your session has expired.'],
		[403, 'You do not have permission to do this, or your session has expired.'],
		[404, 'This item no longer exists.'],
		[500, 'The backend returned an error.']
	])('returns a message on %i', async (status, message) => {
		djangoReplies(status, {});
		expect(await send('restaurant/tables/5/', { method: 'PATCH' })).toBe(message);
	});

	// fa finta che il numero esista già
	// verifica che torni il messaggio di errore corretto etc...
	test.each([
		[{ number: ['Already exists.'] }, 'number: Already exists.'],
		[{ name: ['Too short.', 'Invalid.'], price: ['Too low.'] }, 'name: Too short. Invalid. price: Too low.'],
		[{ detail: 'Cannot delete.' }, 'Cannot delete.'],
		[{ non_field_errors: ['Not valid.'] }, 'Not valid.']
	])('turns the Django errors %j into a sentence', async (data, message) => {
		djangoReplies(400, data);
		expect(await send('restaurant/tables/', { method: 'POST' })).toBe(message);
	});

	// fa finta che django mandi HTML invece che JSON
	// verifica che torni "Invalid data"
	test('handles a 400 that is not JSON', async () => {
		fetchMock.mockResolvedValue(new Response('<html>', { status: 400 }));
		expect(await send('restaurant/tables/', { method: 'POST' })).toBe('Invalid data.');
	});
});

// risposte strane o ostili: la GUI deve restare prevedibile
describe('stress', () => {
	// fa finta che django rifiuti senza spiegazioni (400)
	// verifica che torni "Invalid data"
	test.each([[{}], [[]], [null], ['text']])('a 400 with unexpected data %j is still an error', async (data) => {
		djangoReplies(400, data);
		expect(await send('restaurant/tables/', { method: 'POST' })).toBe('Invalid data.');
	});


	// fa finta che django mandi un errore 500 con dettagli sensibili
	// verifica che la GUI non li mostri
	test('a server error does not expose its details', async () => {
		djangoReplies(500, { detail: 'Internal database details' });
		expect(await send('restaurant/tables/', { method: 'POST' })).not.toContain('database');
	});

	// fa finta che la fetch fallisca con un errore di rete
	// verifica che la GUI non mostri i dettagli sensibili dell'errore
	test('a network error does not expose its details', async () => {
		fetchMock.mockRejectedValue(new Error('Sensitive connection details'));
		await expect(request('restaurant/tables/')).rejects.toMatchObject({
			status: 503,
			body: { message: 'The backend is not responding. Is it running?' }
		});
	});
});
