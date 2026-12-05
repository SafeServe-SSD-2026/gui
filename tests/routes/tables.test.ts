import { expect, test } from 'vitest';
import { actions, load } from '../../src/routes/tables/+page.server.ts';
import { djangoReplies, fetchMock, formRequest, sentToDjango, useFakeDjango } from '../helpers.ts';

// da qui in poi fetch è finta: Django non viene mai chiamato davvero
useFakeDjango();

// il token che hooks.server.ts metterebbe in locals
const locals = { token: 'abc' };

// fa finta che Django risponda con i tavoli 12 e 3, in quest'ordine
// verifica che tornino ordinati per numero (3, 12) e che sia partita una GET con il token
test('load returns the tables sorted by number', async () => {
	djangoReplies(200, [
		{ id: 1, number: 12 },
		{ id: 2, number: 3 }
	]);

	expect(await load({ locals } as never)).toEqual({
		tables: [
			{ id: 2, number: 3 },
			{ id: 1, number: 12 }
		]
	});
	expect(sentToDjango()).toMatchObject({ call: 'GET restaurant/tables/', token: 'Token abc' });
});

// elenco dei casi usato dai due test qui sotto, per non scriverli tre volte
// in ogni riga:
// azione, campi del form, chiamata a Django, corpo
const cases = [
	['create', { number: '5' }, 'POST restaurant/tables/', { number: '5' }],
	['update', { id: '7', number: '5' }, 'PATCH restaurant/tables/7/', { number: '5' }],
	['delete', { id: '7' }, 'DELETE restaurant/tables/7/', undefined]
] as const;

// fa finta che l'utente aggiunga, modifichi o elimini un tavolo e che Django accetti
// verifica che a Django arrivi la richiesta giusta: create -> POST, update -> PATCH, delete -> DELETE
// toBeUndefined vuol dire che l'azione non ha restituito errori
test.each(cases)('%s sends the right request to Django', async (name, fields, call, body) => {
	djangoReplies(200, {});

	expect(await actions[name]({ request: formRequest(fields), locals } as never)).toBeUndefined();
	expect(sentToDjango()).toEqual({ call, token: 'Token abc', body });
});

// fa finta che Django rifiuti l'operazione (400)
// verifica che il messaggio di Django arrivi alla pagina
test.each(cases)('%s shows the error returned by Django', async (name, fields) => {
	djangoReplies(400, { detail: 'Rejected.' });

	const result = await actions[name]({ request: formRequest(fields), locals } as never);
	expect(result).toMatchObject({ status: 400, data: { message: 'Rejected.' } });
});

// fa finta che qualcuno cambi l'id nascosto del form in ../dishes/1, per colpire un piatto invece di un tavolo
// verifica che esca un errore 404 e che Django non venga nemmeno chiamato
test.each(['update', 'delete'] as const)('%s with a fake id never calls Django', async (name) => {
	const request = formRequest({ id: '../dishes/1', number: '5' });

	await expect(actions[name]({ request, locals } as never)).rejects.toMatchObject({ status: 404 });
	expect(fetchMock).not.toHaveBeenCalled();
});