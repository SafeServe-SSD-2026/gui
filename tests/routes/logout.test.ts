import { expect, test, vi } from 'vitest';
import { actions } from '../../src/routes/logout/+page.server.ts';
import { djangoReplies, fetchMock, sentToDjango, useFakeDjango } from '../helpers.ts';

useFakeDjango();

function logout() {
	const cookies = { delete: vi.fn() };
	return { cookies, result: actions.default({ cookies, locals: { token: 'abc' } } as never) };
}

// cancella il cookie e reindirizza a /login qualunque sia la risposta di Django
test.each([200, 403, 500])('deletes the cookie and opens the login when Django replies %i', async (status) => {
	djangoReplies(status, {});
	const { cookies, result } = logout();

	await expect(result).rejects.toMatchObject({ status: 303, location: '/login' });
	expect(cookies.delete).toHaveBeenCalledExactlyOnceWith('token', { path: '/' });
	expect(sentToDjango()).toMatchObject({ call: 'POST auth/logout/', token: 'Token abc' });
});

// backend spento: 503, ma il cookie viene cancellato lo stesso
test('deletes the cookie even when the backend is down', async () => {
	fetchMock.mockRejectedValue(new TypeError('fetch failed'));
	const { cookies, result } = logout();

	await expect(result).rejects.toMatchObject({ status: 503 });
	expect(cookies.delete).toHaveBeenCalledOnce();
});