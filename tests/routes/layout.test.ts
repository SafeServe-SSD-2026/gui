import { expect, test } from 'vitest';
import { load as loadLayout } from '../../src/routes/+layout.server.ts';
import { load as loadHome } from '../../src/routes/+page.server.ts';
import { djangoReplies, fetchMock, sentToDjango, useFakeDjango } from '../helpers.ts';

useFakeDjango();

// senza token l'utente risulta non loggato e Django non viene chiamato
test('without a token the layout knows the user is logged out', async () => {
	expect(await loadLayout({ locals: {} } as never)).toEqual({ loggedIn: false, user: null });
	expect(fetchMock).not.toHaveBeenCalled();
});

// restituisce solo username e ruolo, mai token o email
test('the layout receives username and role, but never the token or the email', async () => {
	djangoReplies(200, { pk: 1, username: 'manager1', email: 'm@example.com', first_name: '', last_name: '', roles: ['managers'] });

	expect(await loadLayout({ locals: { token: 'abc' } } as never)).toEqual({
		loggedIn: true,
		user: { username: 'manager1', role: 'manager' }
	});
	expect(sentToDjango()).toMatchObject({ call: 'GET auth/user/', token: 'Token abc' });
});

// i gruppi di Django diventano il ruolo più alto
test.each([
	[['waiters'], 'waiter'],
	[['managers'], 'manager'],
	[['waiters', 'managers'], 'manager'],
	[[], null],
	[undefined, null]
])('roles %j become the role %s', async (roles, role) => {
	djangoReplies(200, { pk: 1, username: 'user', roles });

	expect(await loadLayout({ locals: { token: 'abc' } } as never)).toEqual({
		loggedIn: true,
		user: { username: 'user', role }
	});
});

// token rifiutato da Django: pagina caricata senza utente
test('if Django rejects the token the page still loads, without the user', async () => {
	djangoReplies(401, { detail: 'Invalid token.' });

	expect(await loadLayout({ locals: { token: 'abc' } } as never)).toEqual({ loggedIn: true, user: null });
});

// la home reindirizza a /dishes
test('the home page redirects to the dishes', () => {
	expect(() => loadHome()).toThrow(expect.objectContaining({ status: 303, location: '/dishes' }));
});
