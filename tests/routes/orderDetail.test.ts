import { expect, test } from 'vitest';
import { actions, load } from '../../src/routes/orders/[id]/+page.server.ts';
import { djangoReplies, fetchMock, formRequest, sentToDjango, useFakeDjango } from '../helpers.ts';

useFakeDjango();

const locals = { token: 'abc' };

const reply = (data: unknown) => new Response(JSON.stringify(data), { status: 200 });

const order = {
	id: 5,
	table: 10,
	seats: 3,
	items: [
		{ id: 1, order: 5, dish: 3, dish_name: 'Carbonara', quantity: 2 },
		{ id: 2, order: 5, dish: 4, dish_name: 'Tiramisu', quantity: 1 }
	],
	total: 3100
};
const tables = [
	{ id: 10, number: 12 },
	{ id: 20, number: 3 }
];
const dishes = [
	{ id: 3, name: 'Carbonara', category: 'FIR', price: 1250, available: true },
	{ id: 4, name: 'Tiramisu', category: 'DES', price: 600, available: true },
	{ id: 6, name: 'Lasagna', category: 'FIR', price: 1400, available: false }
];

// load aggiunge numero tavolo, prezzi, subtotali e solo i piatti disponibili
test('load reads the order and adds table number, prices, subtotals and available dishes', async () => {
	fetchMock
		.mockResolvedValueOnce(reply(order))
		.mockResolvedValueOnce(reply(tables))
		.mockResolvedValueOnce(reply(dishes));

	expect(await load({ params: { id: '5' }, locals } as never)).toEqual({
		order: {
			...order,
			items: [
				{ ...order.items[0], price: 1250, subtotal: 2500 },
				{ ...order.items[1], price: 600, subtotal: 600 }
			]
		},
		tableNumber: 12,
		dishes: [dishes[0], dishes[1]]
	});

	const urls = fetchMock.mock.calls.map(([url]) => String(url).split('/api/v1/')[1]);
	expect(urls).toEqual(['restaurant/orders/5/', 'restaurant/tables/', 'restaurant/dishes/']);
});

// piatto non più nella lista: prezzo e subtotale 0; tavolo sconosciuto: nessun numero
test('load uses price 0 for missing dishes and no number for an unknown table', async () => {
	fetchMock
		.mockResolvedValueOnce(reply({ ...order, table: 99 }))
		.mockResolvedValueOnce(reply(tables))
		.mockResolvedValueOnce(reply([dishes[1]]));

	expect(await load({ params: { id: '5' }, locals } as never)).toEqual({
		order: {
			...order,
			table: 99,
			items: [
				{ ...order.items[0], price: 0, subtotal: 0 },
				{ ...order.items[1], price: 600, subtotal: 600 }
			]
		},
		tableNumber: undefined,
		dishes: [dishes[1]]
	});
});

// ordine inesistente: 404
test('load gives 404 when the order does not exist', async () => {
	fetchMock.mockImplementation(async () => new Response(null, { status: 404 }));

	await expect(load({ params: { id: '99' }, locals } as never)).rejects.toMatchObject({ status: 404 });
});

// id falso nell'URL: 404 senza chiamare Django
test('a fake id in the URL never calls Django', async () => {
	await expect(load({ params: { id: '../tables/1' }, locals } as never)).rejects.toMatchObject({ status: 404 });
	expect(fetchMock).not.toHaveBeenCalled();
});

const cases = [
	['updateItem', { item: '7', quantity: '4' }, 'PATCH restaurant/order-items/7/', { quantity: '4' }],
	['removeItem', { item: '7' }, 'DELETE restaurant/order-items/7/', undefined]
] as const;

// updateItem/removeItem inviano la richiesta giusta
test.each(cases)('%s sends the right request to Django', async (name, fields, call, body) => {
	djangoReplies(200, {});

	const event = { params: { id: '5' }, request: formRequest(fields), locals } as never;
	expect(await actions[name](event)).toBeUndefined();
	expect(sentToDjango()).toEqual({ call, token: 'Token abc', body });
});

// updateItem/removeItem mostrano l'errore di Django
test.each(cases)('%s shows the error returned by Django', async (name, fields) => {
	djangoReplies(400, { quantity: ['Total quantity for this dish cannot exceed 50'] });

	const event = { params: { id: '5' }, request: formRequest(fields), locals } as never;
	expect(await actions[name](event)).toMatchObject({
		status: 400,
		data: { message: 'quantity: Total quantity for this dish cannot exceed 50' }
	});
});

// id riga falso: 404 senza chiamare Django
test.each([
	['updateItem', { item: '../tables/1', quantity: '4' }],
	['removeItem', { item: '../tables/1' }]
] as const)('%s with a fake id never calls Django', async (name, fields) => {
	const event = { params: { id: '5' }, request: formRequest(fields), locals } as never;

	await expect(actions[name](event)).rejects.toMatchObject({ status: 404 });
	expect(fetchMock).not.toHaveBeenCalled();
});

// updateSeats invia i nuovi coperti
test('updateSeats sends the new seats to Django', async () => {
	djangoReplies(200, { id: 5, table: 10, seats: 4 });

	const event = { params: { id: '5' }, request: formRequest({ seats: '4' }), locals } as never;
	expect(await actions.updateSeats(event)).toBeUndefined();
	expect(sentToDjango()).toEqual({ call: 'PATCH restaurant/orders/5/', token: 'Token abc', body: { seats: '4' } });
});

// updateSeats mostra l'errore di Django
test('updateSeats shows the error returned by Django', async () => {
	djangoReplies(400, { seats: ['Ensure this value is less than or equal to 30.'] });

	const event = { params: { id: '5' }, request: formRequest({ seats: '31' }), locals } as never;
	expect(await actions.updateSeats(event)).toMatchObject({
		status: 400,
		data: { message: 'seats: Ensure this value is less than or equal to 30.' }
	});
});

// delete elimina l'ordine e torna a /orders
test('delete removes the order, then opens the list', async () => {
	djangoReplies(204);

	const event = { params: { id: '5' }, request: formRequest({}), locals } as never;
	await expect(actions.delete(event)).rejects.toMatchObject({ status: 303, location: '/orders' });
	expect(sentToDjango()).toMatchObject({ call: 'DELETE restaurant/orders/5/', token: 'Token abc' });
});

// delete da cameriere mostra l'errore sui permessi
test('delete by a waiter shows the permission error', async () => {
	djangoReplies(403, { detail: 'You do not have permission to perform this action.' });

	const event = { params: { id: '5' }, request: formRequest({}), locals } as never;
	expect(await actions.delete(event)).toMatchObject({
		status: 400,
		data: { message: expect.stringContaining('You do not have permission') }
	});
});

// id falso nell'URL: 404 senza chiamare Django
test.each(['updateSeats', 'delete'] as const)('%s with a fake id in the URL never calls Django', async (name) => {
	const event = { params: { id: '../tables/1' }, request: formRequest({ seats: '4' }), locals } as never;

	await expect(actions[name](event)).rejects.toMatchObject({ status: 404 });
	expect(fetchMock).not.toHaveBeenCalled();
});

function cartRequest(lines: [string, string][]): Request {
	const body = new URLSearchParams();
	for (const [dish, quantity] of lines) {
		body.append('dish', dish);
		body.append('quantity', quantity);
	}
	return new Request('http://localhost/', { method: 'POST', body });
}

function allSentToDjango() {
	return fetchMock.mock.calls.map(([url, options]) => ({
		call: `${options?.method} ${String(url).split('/api/v1/')[1]}`,
		body: JSON.parse(String(options?.body))
	}));
}

// addItems invia una POST per ogni riga del carrello
test('addItems sends one request per cart line', async () => {
	fetchMock.mockImplementation(async () => new Response('{}', { status: 201 }));

	const event = { params: { id: '5' }, request: cartRequest([['3', '2'], ['4', '1']]), locals } as never;
	expect(await actions.addItems(event)).toBeUndefined();
	expect(allSentToDjango()).toEqual([
		{ call: 'POST restaurant/order-items/', body: { order: 5, dish: 3, quantity: '2' } },
		{ call: 'POST restaurant/order-items/', body: { order: 5, dish: 4, quantity: '1' } }
	]);
});

// addItems riporta solo le righe rifiutate da Django
test('addItems reports only the lines Django rejected', async () => {
	fetchMock
		.mockResolvedValueOnce(new Response('{}', { status: 201 }))
		.mockResolvedValueOnce(new Response(JSON.stringify({ dish: ['Dish not available'] }), { status: 400 }));

	const event = { params: { id: '5' }, request: cartRequest([['3', '2'], ['4', '1']]), locals } as never;
	expect(await actions.addItems(event)).toMatchObject({
		status: 400,
		data: { message: '1 sent, 1 not added:', failed: [{ dish: 4, message: 'dish: Dish not available' }] }
	});
	expect(fetchMock).toHaveBeenCalledTimes(2);
});

// carrello vuoto: errore senza chiamare Django
test('addItems with an empty cart never calls Django', async () => {
	const event = { params: { id: '5' }, request: cartRequest([]), locals } as never;

	expect(await actions.addItems(event)).toMatchObject({ status: 400, data: { message: 'The cart is empty.' } });
	expect(fetchMock).not.toHaveBeenCalled();
});

// id piatto falso: 404 senza chiamare Django, nemmeno per le righe valide
test('addItems with a fake dish id never calls Django', async () => {
	const event = { params: { id: '5' }, request: cartRequest([['3', '2'], ['../tables/1', '1']]), locals } as never;

	await expect(actions.addItems(event)).rejects.toMatchObject({ status: 404 });
	expect(fetchMock).not.toHaveBeenCalled();
});
