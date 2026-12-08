import { describe, expect, test } from 'vitest';
import * as list from '../../src/routes/dishes/+page.server.ts';
import * as edit from '../../src/routes/dishes/[id]/+page.server.ts';
import * as create from '../../src/routes/dishes/new/+page.server.ts';
import { djangoReplies, fetchMock, formRequest, sentToDjango, useFakeDjango } from '../helpers.ts';

useFakeDjango();

const locals = { token: 'abc' };
const carbonara = { id: 3, name: 'Carbonara', category: 'FIR', price: 1250, available: true };
const cheesecake = { id: 4, name: 'Cheesecake', category: 'DES', price: 600, available: false };

describe('dish list', () => {
	// filtra per categoria; una categoria non valida viene ignorata
	test.each([
		['', null, [carbonara, cheesecake]],
		['?category=DES', 'DES', [cheesecake]],
		['?category=DRI', 'DRI', []],
		['?category=xxx', null, [carbonara, cheesecake]]
	])('/dishes%s filters by %j', async (query, category, dishes) => {
		djangoReplies(200, [carbonara, cheesecake]);
		const url = new URL(`http://localhost/dishes${query}`);

		expect(await list.load({ locals, url } as never)).toEqual({ category, view: 'grid', dishes });
		expect(sentToDjango()).toMatchObject({ call: 'GET restaurant/dishes/', token: 'Token abc' });
	});

	// legge la vista (griglia/lista) dall'URL
	test.each([
		['', 'grid'],
		['?view=list', 'list'],
		['?category=DES&view=list', 'list'],
		['?view=xxx', 'grid']
	])('/dishes%s shows the %s view', async (query, view) => {
		djangoReplies(200, [carbonara, cheesecake]);
		const url = new URL(`http://localhost/dishes${query}`);

		expect(await list.load({ locals, url } as never)).toMatchObject({ view });
	});

	// delete invia DELETE a Django
	test('delete sends the right request to Django', async () => {
		djangoReplies(204);

		expect(await list.actions.delete({ request: formRequest({ id: '4' }), locals } as never)).toBeUndefined();
		expect(sentToDjango()).toMatchObject({ call: 'DELETE restaurant/dishes/4/', token: 'Token abc' });
	});

	// delete mostra l'errore di Django
	test('delete shows the error returned by Django', async () => {
		djangoReplies(400, { detail: 'Dish in an order.' });

		const result = await list.actions.delete({ request: formRequest({ id: '4' }), locals } as never);
		expect(result).toMatchObject({ status: 400, data: { message: 'Dish in an order.' } });
	});

	// delete con id falso: 404 senza chiamare Django
	test('delete with a fake id never calls Django', async () => {
		const request = formRequest({ id: '../tables/1' });

		await expect(list.actions.delete({ request, locals } as never)).rejects.toMatchObject({ status: 404 });
		expect(fetchMock).not.toHaveBeenCalled();
	});
});

describe('edit page', () => {
	// load chiede a Django il piatto dell'URL
	test('load reads the dish in the URL', async () => {
		djangoReplies(200, carbonara);

		const parent = async () => ({ user: { username: 'm', role: 'manager' } });
		expect(await edit.load({ params: { id: '3' }, locals, parent } as never)).toEqual({ dish: carbonara });
		expect(sentToDjango()).toMatchObject({ call: 'GET restaurant/dishes/3/', token: 'Token abc' });
	});

	// un cameriere non può aprire i form dei piatti (403)
	test('waiters cannot open the dish forms', async () => {
		const parent = async () => ({ user: { username: 'w', role: 'waiter' } });

		await expect(edit.load({ params: { id: '3' }, locals, parent } as never)).rejects.toMatchObject({ status: 403 });
		await expect(create.load({ parent } as never)).rejects.toMatchObject({ status: 403 });
		expect(fetchMock).not.toHaveBeenCalled();
	});

	// id falso nell'URL: 404 senza chiamare Django
	test('a fake id in the URL never calls Django', async () => {
		const event = { params: { id: '../tables/1' }, request: formRequest({}), locals } as never;

		await expect(edit.load(event)).rejects.toMatchObject({ status: 404 });
		await expect(edit.actions.default(event)).rejects.toMatchObject({ status: 404 });
		expect(fetchMock).not.toHaveBeenCalled();
	});
});

describe.each([
	['create', create.actions.default, 'POST restaurant/dishes/'],
	['edit', edit.actions.default, 'PATCH restaurant/dishes/3/']
])('%s form', (_name, action, call) => {
	const fields = { name: 'Carbonara', category: 'FIR', price: '12,50', available: 'on' };
	const values = { ...fields, available: true };
	const submit = (changes = {}) =>
		action({ params: { id: '3' }, request: formRequest({ ...fields, ...changes }), locals } as never);

	// invia il prezzo in centesimi e torna alla lista
	test('sends the dish with the price in cents, then opens the list', async () => {
		djangoReplies(200, carbonara);

		await expect(submit()).rejects.toMatchObject({ status: 303, location: '/dishes' });
		expect(sentToDjango()).toEqual({ call, token: 'Token abc', body: { ...values, price: 1250 } });
	});

	// mostra l'errore di Django e mantiene i valori inseriti
	test('shows the error returned by Django and keeps the typed values', async () => {
		djangoReplies(400, { name: ['Enter a valid value.'] });

		expect(await submit()).toMatchObject({
			status: 400,
			data: { values, message: 'name: Enter a valid value.' }
		});
	});

	// prezzo non valido: errore senza chiamare Django
	test('with an invalid price never calls Django', async () => {
		expect(await submit({ price: 'abc' })).toMatchObject({
			status: 400,
			data: { values: { ...values, price: 'abc' }, message: expect.stringContaining('Invalid price') }
		});
		expect(fetchMock).not.toHaveBeenCalled();
	});
});