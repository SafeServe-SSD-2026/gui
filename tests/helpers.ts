import { afterEach, beforeEach, vi } from 'vitest';

// fetch finta, condivisa dai test delle pagine
export const fetchMock = vi.fn<typeof fetch>();

// da chiamare all'inizio di un file di test: sostituisce fetch prima di ogni test e la ripristina dopo
export function useFakeDjango() {
	beforeEach(() => {
		vi.stubGlobal('fetch', fetchMock);
	});
	afterEach(() => {
		fetchMock.mockReset();
		vi.unstubAllGlobals();
	});
}

// decide cosa risponde il finto Django
export function djangoReplies(status: number, data?: unknown) {
	fetchMock.mockResolvedValue(new Response(data === undefined ? null : JSON.stringify(data), { status }));
}

// la richiesta arrivata al finto Django, in una forma comoda da confrontare
export function sentToDjango() {
	const [url, options] = fetchMock.mock.calls[0];
	return {
		call: `${options?.method} ${String(url).split('/api/v1/')[1]}`,
		token: (options?.headers as Record<string, string>).Authorization,
		body: options?.body ? JSON.parse(String(options.body)) : undefined
	};
}

// la richiesta che il browser manda a SvelteKit quando invii un form
export function formRequest(fields: Record<string, string>): Request {
	return new Request('http://localhost/', { method: 'POST', body: new URLSearchParams(fields) });
}