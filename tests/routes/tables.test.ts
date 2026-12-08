import { expect, test } from 'vitest';
import { actions, load } from '../../src/routes/tables/+page.server.ts';
import { djangoReplies, fetchMock, formRequest, sentToDjango, useFakeDjango } from '../helpers.ts';

useFakeDjango();

const locals = { token: 'abc' };

// load restituisce i tavoli ordinati per numero
test('load returns the tables sorted by number', async () => {
	djangoReplies(200, [
		{ id: 1, number: 12 },
		{ id: 2, number: 3 }
	]);

	const url = new URL('http://localhost/tables');
	expect(await load({ locals, url } as never)).toEqual({
		view: 'grid',
		tables: [
			{ id: 2, number: 3 },
			{ id: 1, number: 12 }
		]
	});
	expect(sentToDjango()).toMatchObject({ call: 'GET restaurant/tables/', token: 'Token abc' });
});

// legge la vista dall'URL
test('load reads the view from the URL', async () => {
	djangoReplies(200, []);

	const url = new URL('http://localhost/tables?view=list');
	expect(await load({ locals, url } as never)).toMatchObject({ view: 'list' });
});

const cases = [
	['create', { number: '5' }, 'POST restaurant/tables/', { number: '5' }],
	['update', { id: '7', number: '5' }, 'PATCH restaurant/tables/7/', { number: '5' }],
	['delete', { id: '7' }, 'DELETE restaurant/tables/7/', undefined]
] as const;

// create/update/delete inviano la richiesta giusta
test.each(cases)('%s sends the right request to Django', async (name, fields, call, body) => {
	djangoReplies(200, {});

	expect(await actions[name]({ request: formRequest(fields), locals } as never)).toBeUndefined();
	expect(sentToDjango()).toEqual({ call, token: 'Token abc', body });
});

// create/update/delete mostrano l'errore di Django
test.each(cases)('%s shows the error returned by Django', async (name, fields) => {
	djangoReplies(400, { detail: 'Rejected.' });

	const result = await actions[name]({ request: formRequest(fields), locals } as never);
	expect(result).toMatchObject({ status: 400, data: { message: 'Rejected.' } });
});

// id falso: 404 senza chiamare Django
test.each(['update', 'delete'] as const)('%s with a fake id never calls Django', async (name) => {
	const request = formRequest({ id: '../dishes/1', number: '5' });

	await expect(actions[name]({ request, locals } as never)).rejects.toMatchObject({ status: 404 });
	expect(fetchMock).not.toHaveBeenCalled();
});