import { expect, test } from 'vitest';
import { actions, load } from '../../src/routes/orders/+page.server.ts';
import { djangoReplies, fetchMock, formRequest, sentToDjango, useFakeDjango } from '../helpers.ts';

useFakeDjango();

const locals = { token: 'abc' };

const reply = (data: unknown) => new Response(JSON.stringify(data), { status: 200 });

const tables = [
	{ id: 10, number: 12 },
	{ id: 20, number: 3 },
	{ id: 30, number: 7 }
];
const first = { id: 1, table: 10, seats: 2, items: [], total: 0 };
const second = { id: 2, table: 20, seats: 4, items: [], total: 1250 };

// load aggiunge il numero del tavolo, ordina per tavolo e trova i tavoli liberi
test('load adds the table number, sorts by table and finds the free tables', async () => {
	fetchMock.mockResolvedValueOnce(reply([first, second])).mockResolvedValueOnce(reply(tables));

	const url = new URL('http://localhost/orders');
	expect(await load({ locals, url } as never)).toEqual({
		view: 'grid',
		orders: [
			{ ...second, tableNumber: 3 },
			{ ...first, tableNumber: 12 }
		],
		freeTables: [{ id: 30, number: 7 }]
	});

	const urls = fetchMock.mock.calls.map(([url]) => String(url).split('/api/v1/')[1]);
	expect(urls).toEqual(['restaurant/orders/', 'restaurant/tables/']);
});

// ordini su tavoli sconosciuti vanno in cima; i tavoli liberi sono ordinati per numero
test('load puts orders on unknown tables first and sorts the free tables', async () => {
	const lost = { id: 3, table: 98, seats: 1, items: [], total: 0 };
	const alsoLost = { id: 4, table: 99, seats: 1, items: [], total: 0 };
	const reversed = [
		{ id: 30, number: 7 },
		{ id: 20, number: 3 },
		{ id: 10, number: 12 }
	];
	fetchMock.mockResolvedValueOnce(reply([first, lost, alsoLost])).mockResolvedValueOnce(reply(reversed));

	const url = new URL('http://localhost/orders');
	expect(await load({ locals, url } as never)).toEqual({
		view: 'grid',
		orders: [
			{ ...lost, tableNumber: undefined },
			{ ...alsoLost, tableNumber: undefined },
			{ ...first, tableNumber: 12 }
		],
		freeTables: [
			{ id: 20, number: 3 },
			{ id: 30, number: 7 }
		]
	});
});

// legge la vista dall'URL
test('load reads the view from the URL', async () => {
	fetchMock.mockResolvedValueOnce(reply([])).mockResolvedValueOnce(reply([]));

	const url = new URL('http://localhost/orders?view=list');
	expect(await load({ locals, url } as never)).toMatchObject({ view: 'list' });
});

// create invia il nuovo ordine a Django
test('create sends the new order to Django', async () => {
	djangoReplies(201, { id: 3, table: 30, seats: 2 });

	const request = formRequest({ table: '30', seats: '2' });
	expect(await actions.create({ request, locals } as never)).toBeUndefined();
	expect(sentToDjango()).toEqual({
		call: 'POST restaurant/orders/',
		token: 'Token abc',
		body: { table: 30, seats: '2' }
	});
});

// create mostra l'errore di Django
test('create shows the error returned by Django', async () => {
	djangoReplies(400, { table: ['order with this table already exists.'] });

	const result = await actions.create({ request: formRequest({ table: '30', seats: '2' }), locals } as never);
	expect(result).toMatchObject({
		status: 400,
		data: { message: 'table: order with this table already exists.' }
	});
});

// id tavolo falso: 404 senza chiamare Django
test('create with a fake table id never calls Django', async () => {
	const request = formRequest({ table: '../dishes/1', seats: '2' });

	await expect(actions.create({ request, locals } as never)).rejects.toMatchObject({ status: 404 });
	expect(fetchMock).not.toHaveBeenCalled();
});
