import { expect, test, vi } from 'vitest';
import { actions } from '../../src/routes/login/+page.server.ts';
import { djangoReplies, fetchMock, formRequest, sentToDjango, useFakeDjango } from '../helpers.ts';

useFakeDjango();

function login() {
	const cookies = { set: vi.fn() };
	const request = formRequest({ username: 'mario', password: 'secret' });
	return { cookies, result: actions.default({ request, cookies } as never) };
}

// login riuscito: token in cookie httpOnly e redirect a /dishes
test('saves the token in an httpOnly cookie and opens the dishes', async () => {
	djangoReplies(200, { key: 'abc' });
	const { cookies, result } = login();

	await expect(result).rejects.toMatchObject({ status: 303, location: '/dishes' });
	expect(sentToDjango()).toEqual({
		call: 'POST auth/login/',
		token: undefined,
		body: { username: 'mario', password: 'secret' }
	});
	expect(cookies.set).toHaveBeenCalledExactlyOnceWith('token', 'abc', {
		path: '/',
		httpOnly: true,
		sameSite: 'lax'
	});
});

// login fallito: messaggio d'errore, nessun cookie, password non restituita
test.each([
	[400, 400, 'Incorrect username or password.'],
	[500, 502, 'Backend error, please try again.']
])('when Django replies %i it fails with %i and sets no cookie', async (django, status, message) => {
	djangoReplies(django, {});
	const { cookies, result } = login();

	expect((await result)?.data).toEqual({ username: 'mario', message });
	expect((await result)?.status).toBe(status);
	expect(cookies.set).not.toHaveBeenCalled();
});

// campi mancanti inviati come stringhe vuote
test('missing fields are sent as empty strings', async () => {
	djangoReplies(400, {});
	await actions.default({ request: formRequest({}), cookies: { set: vi.fn() } } as never);
	expect(sentToDjango().body).toEqual({ username: '', password: '' });
});

// backend spento: errore 503
test('shows an error page when the backend is down', async () => {
	fetchMock.mockRejectedValue(new TypeError('fetch failed'));
	await expect(login().result).rejects.toMatchObject({ status: 503 });
});