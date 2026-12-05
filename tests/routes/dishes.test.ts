import { describe, expect, test } from 'vitest';
import * as list from '../../src/routes/dishes/+page.server.ts';
import * as edit from '../../src/routes/dishes/[id]/+page.server.ts';
import * as create from '../../src/routes/dishes/new/+page.server.ts';
import { djangoReplies, fetchMock, formRequest, sentToDjango, useFakeDjango } from '../helpers.ts';

// da qui in poi fetch è finta: Django non viene mai chiamato davvero
useFakeDjango();

// il token che hooks.server.ts metterebbe in locals, e due piatti di esempio
const locals = { token: 'abc' };
const carbonara = { id: 3, name: 'Carbonara', category: 'FIR', price: 1250, available: true };
const cheesecake = { id: 4, name: 'Cheesecake', category: 'DES', price: 600, available: false };

// pagina /dishes: lista, filtro ed eliminazione
describe('dish list', () => {
	// fa finta che Django risponda sempre con Carbonara e Cheesecake, e che cambi solo l'URL
	// verifica quali piatti restano: senza filtro tutti, con DES solo il dolce, con DRI nessuno,
	// con una categoria inventata (xxx) tutti
	// in ogni riga: parte finale dell'URL, categoria riconosciuta, piatti che devono restare
	test.each([
		['', null, [carbonara, cheesecake]],
		['?category=DES', 'DES', [cheesecake]],
		['?category=DRI', 'DRI', []],
		['?category=xxx', null, [carbonara, cheesecake]]
	])('/dishes%s filters by %j', async (query, category, dishes) => {
		djangoReplies(200, [carbonara, cheesecake]);
		const url = new URL(`http://localhost/dishes${query}`);

		expect(await list.load({ locals, url } as never)).toEqual({ category, dishes });
		expect(sentToDjango()).toMatchObject({ call: 'GET restaurant/dishes/', token: 'Token abc' });
	});

	// fa finta che l'utente elimini il piatto 4 e che Django accetti (204)
	// verifica che a Django arrivi DELETE restaurant/dishes/4/ con il token
	test('delete sends the right request to Django', async () => {
		djangoReplies(204);

		expect(await list.actions.delete({ request: formRequest({ id: '4' }), locals } as never)).toBeUndefined();
		expect(sentToDjango()).toMatchObject({ call: 'DELETE restaurant/dishes/4/', token: 'Token abc' });
	});

	// fa finta che Django rifiuti perché il piatto è in un ordine
	// verifica che il messaggio di Django arrivi alla pagina
	test('delete shows the error returned by Django', async () => {
		djangoReplies(400, { detail: 'Dish in an order.' });

		const result = await list.actions.delete({ request: formRequest({ id: '4' }), locals } as never);
		expect(result).toMatchObject({ status: 400, data: { message: 'Dish in an order.' } });
	});

	// fa finta che qualcuno cambi l'id nascosto in ../tables/1, per colpire un tavolo invece di un piatto
	// verifica che esca un errore 404 e che Django non venga nemmeno chiamato
	test('delete with a fake id never calls Django', async () => {
		const request = formRequest({ id: '../tables/1' });

		await expect(list.actions.delete({ request, locals } as never)).rejects.toMatchObject({ status: 404 });
		expect(fetchMock).not.toHaveBeenCalled();
	});
});

// pagina /dishes/3: apertura del form di modifica
describe('edit page', () => {
	// fa finta che l'utente apra /dishes/3
	// verifica che venga chiesto a Django il piatto 3 e che arrivi alla pagina, per riempire il form
	test('load reads the dish in the URL', async () => {
		djangoReplies(200, carbonara);

		expect(await edit.load({ params: { id: '3' }, locals } as never)).toEqual({ dish: carbonara });
		expect(sentToDjango()).toMatchObject({ call: 'GET restaurant/dishes/3/', token: 'Token abc' });
	});

	// fa finta che l'id nell'URL sia falso, sia quando si apre la pagina (load) sia quando si salva (default)
	// verifica che esca un errore 404 e che Django non venga nemmeno chiamato
	test('a fake id in the URL never calls Django', async () => {
		const event = { params: { id: '../tables/1' }, request: formRequest({}), locals } as never;

		await expect(edit.load(event)).rejects.toMatchObject({ status: 404 });
		await expect(edit.actions.default(event)).rejects.toMatchObject({ status: 404 });
		expect(fetchMock).not.toHaveBeenCalled();
	});
});

// i tre test qui sotto vengono eseguiti due volte: una per il form di creazione, una per quello di modifica
// creare e modificare si comportano allo stesso modo: cambia solo la chiamata a Django
describe.each([
	['create', create.actions.default, 'POST restaurant/dishes/'],
	['edit', edit.actions.default, 'PATCH restaurant/dishes/3/']
])('%s form', (_name, action, call) => {
	// fields: quello che l'utente scrive nel form
	// values: gli stessi valori come li legge readDishForm (la checkbox 'on' diventa true)
	// submit: compila il form e preme Save. Con submit({ price: 'abc' }) cambia solo il prezzo
	const fields = { name: 'Carbonara', category: 'FIR', price: '12,50', available: 'on' };
	const values = { ...fields, available: true };
	const submit = (changes = {}) =>
		action({ params: { id: '3' }, request: formRequest({ ...fields, ...changes }), locals } as never);

	// fa finta che l'utente salvi la Carbonara a 12,50 e che Django accetti
	// verifica che a Django arrivi il prezzo in centesimi (1250) e che l'utente torni alla lista
	test('sends the dish with the price in cents, then opens the list', async () => {
		djangoReplies(200, carbonara);

		await expect(submit()).rejects.toMatchObject({ status: 303, location: '/dishes' });
		expect(sentToDjango()).toEqual({ call, token: 'Token abc', body: { ...values, price: 1250 } });
	});

	// fa finta che Django rifiuti il nome
	// verifica che alla pagina tornino il messaggio e i valori scritti, così l'utente non deve riscriverli
	test('shows the error returned by Django and keeps the typed values', async () => {
		djangoReplies(400, { name: ['Enter a valid value.'] });

		expect(await submit()).toMatchObject({
			status: 400,
			data: { values, message: 'name: Enter a valid value.' }
		});
	});

	// fa finta che l'utente scriva abc come prezzo
	// verifica che torni l'errore sul prezzo e che Django non venga nemmeno chiamato
	test('with an invalid price never calls Django', async () => {
		expect(await submit({ price: 'abc' })).toMatchObject({
			status: 400,
			data: { values: { ...values, price: 'abc' }, message: expect.stringContaining('Invalid price') }
		});
		expect(fetchMock).not.toHaveBeenCalled();
	});
});