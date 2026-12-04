import { expect, test, vi } from 'vitest';
import { handle } from '../src/hooks.server.ts';

// simula una richiesta del browser, con o senza il cookie del token
function visit(path: string, token?: string) {
	const event = {
		url: new URL(path, 'http://localhost'),
		cookies: { get: (name: string) => (name === 'token' ? token : undefined) },
		locals: {} as App.Locals
	};
	const resolve = vi.fn(async () => new Response('page'));
	return { event, resolve, result: handle({ event, resolve } as never) };
}

// fa finta che un utente apre senza token /,/dishes,/tables,/logout,/login/other
// verifica che venga reindirizzato al login e che la pagina non venga eseguita
test.each(['/', '/dishes', '/tables', '/logout', '/login/other'])(
	'without a token %s redirects to the login',
	async (path) => {
		const { resolve, result } = visit(path);

		await expect(result).rejects.toMatchObject({ status: 303, location: '/login' });
		expect(resolve).not.toHaveBeenCalled(); // la pagina non viene nemmeno eseguita
	}
);

// fa finta che un utente apra senza token /login,/login/other
// verifica che la pagina venga eseguita 
test('the login page opens without a token', async () => {
	const { resolve, result } = visit('/login');
	await result;
	expect(resolve).toHaveBeenCalledOnce();
});

// fa finta che un utente con il token abc apra /dishes
// verifica che la pagina venga eseguita e che il token sia in locals
test('with a token the page opens and finds it in locals', async () => {
	const { event, resolve, result } = visit('/dishes', 'abc');
	await result;
	expect(event.locals.token).toBe('abc');
	expect(resolve).toHaveBeenCalledWith(event);
});