import { expect, test } from 'vitest';
import { load as loadLayout } from '../../src/routes/+layout.server.ts';
import { load as loadHome } from '../../src/routes/+page.server.ts';

// fa finta che apra una pagina prima un utente con il token abc, poi uno senza token
// verifica che torni loggedIn true nel primo caso e false nel secondo
// toEqual vuole SOLO loggedIn: se tornasse anche il token (che arriverebbe al browser) il test fallirebbe
test('the layout knows if the user is logged in, but never receives the token', async () => {
	expect(await loadLayout({ locals: { token: 'abc' } } as never)).toEqual({ loggedIn: true });
	expect(await loadLayout({ locals: {} } as never)).toEqual({ loggedIn: false });
});

// fa finta che un utente apra la home /
// verifica che venga mandato a /dishes
test('the home page redirects to the dishes', () => {
	expect(() => loadHome()).toThrow(expect.objectContaining({ status: 303, location: '/dishes' }));
});