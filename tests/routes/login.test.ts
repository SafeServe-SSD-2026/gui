import { expect, test, vi } from 'vitest';
import { actions } from '../../src/routes/login/+page.server.ts';
import { djangoReplies, fetchMock, formRequest, sentToDjango, useFakeDjango } from '../helpers.ts';

// da qui in poi fetch è finta: Django non viene mai chiamato davvero
useFakeDjango();

// simula l'utente mario che compila il form di login e preme Log in
// cookies è finto: ricorda se e come è stato salvato il cookie
function login() {
	const cookies = { set: vi.fn() };
	const request = formRequest({ username: 'mario', password: 'secret' });
	return { cookies, result: actions.default({ request, cookies } as never) };
}


// fa finta che username e password siano giusti: Django risponde con il token abc
// verifica che a Django arrivino le credenziali, che il token finisca in un cookie httpOnly
// e che l'utente venga mandato a /dishes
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

// fa finta che le credenziali siano sbagliate (400) o che Django si rompa (500)
// verifica che torni il messaggio giusto e che non venga salvato nessun cookie
// in ogni riga: risposta di Django, errore della GUI, messaggio per l'utente
test.each([
	[400, 400, 'Incorrect username or password.'],
	[500, 502, 'Backend error, please try again.']
])('when Django replies %i it fails with %i and sets no cookie', async (django, status, message) => {
	djangoReplies(django, {});
	const { cookies, result } = login();

	// toEqual controlla tutti i campi: la password non deve tornare alla pagina
	expect((await result)?.data).toEqual({ username: 'mario', message });
	expect((await result)?.status).toBe(status);
	expect(cookies.set).not.toHaveBeenCalled();
});

// fa finta che arrivi un form vuoto, senza username e password
// verifica che a Django arrivino due testi vuoti e che niente si rompa
test('missing fields are sent as empty strings', async () => {
	djangoReplies(400, {});
	await actions.default({ request: formRequest({}), cookies: { set: vi.fn() } } as never);
	expect(sentToDjango().body).toEqual({ username: '', password: '' });
});

// fa finta che Django sia spento
// verifica che esca un errore 503
test('shows an error page when the backend is down', async () => {
	fetchMock.mockRejectedValue(new TypeError('fetch failed'));
	await expect(login().result).rejects.toMatchObject({ status: 503 });
});