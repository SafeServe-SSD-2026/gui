import { expect, test, vi } from 'vitest';
import { actions } from '../../src/routes/logout/+page.server.ts';
import { djangoReplies, fetchMock, sentToDjango, useFakeDjango } from '../helpers.ts';

// da qui in poi fetch è finta: Django non viene mai chiamato davvero
useFakeDjango();

// simula un utente con il token abc che preme Log out
// cookies è finto: ricorda se il cookie è stato cancellato
function logout() {
	const cookies = { delete: vi.fn() };
	return { cookies, result: actions.default({ cookies, locals: { token: 'abc' } } as never) };
}

// fa finta che Django risponda 200 (tutto bene), 403 o 500
// verifica che in tutti i casi il cookie venga cancellato, che a Django arrivi il token da eliminare
// e che l'utente venga mandato a /login
// anche se Django rifiuta, per esempio perché il token è scaduto, l'utente deve uscire
test.each([200, 403, 500])('deletes the cookie and opens the login when Django replies %i', async (status) => {
	djangoReplies(status, {});
	const { cookies, result } = logout();

	await expect(result).rejects.toMatchObject({ status: 303, location: '/login' });
	expect(cookies.delete).toHaveBeenCalledExactlyOnceWith('token', { path: '/' });
	expect(sentToDjango()).toMatchObject({ call: 'POST auth/logout/', token: 'Token abc' });
});

// fa finta che Django sia spento
// verifica che esca un errore 503, ma che il cookie sia stato cancellato lo stesso
test('deletes the cookie even when the backend is down', async () => {
	fetchMock.mockRejectedValue(new TypeError('fetch failed'));
	const { cookies, result } = logout();

	await expect(result).rejects.toMatchObject({ status: 503 });
	expect(cookies.delete).toHaveBeenCalledOnce();
});