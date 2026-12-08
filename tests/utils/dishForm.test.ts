import { expect, test } from 'vitest';
import { readDishForm } from '#lib/utils/dishForm.ts';

function formWith(fields: Record<string, string>): FormData {
	const form = new FormData();
	for (const [name, value] of Object.entries(fields)) form.set(name, value);
	return form;
}

// mantiene i valori inseriti e converte il prezzo in centesimi
test('keeps the typed values and converts the price for Django', () => {
	const form = formWith({ name: 'Carbonara', category: 'FIR', price: '12,50', available: 'on' });

	expect(readDishForm(form)).toEqual({
		values: { name: 'Carbonara', category: 'FIR', price: '12,50', available: true },
		body: { name: 'Carbonara', category: 'FIR', price: 1250, available: true }
	});
});

// checkbox non spuntata: piatto non disponibile
test('an unchecked checkbox means not available', () => {
	const form = formWith({ name: 'Carbonara', category: 'FIR', price: '12,50' });
	expect(readDishForm(form).body?.available).toBe(false);
});

// prezzo non valido: niente body, ma i valori restano
test('with an invalid price there is no body, but the values are kept', () => {
	const { values, body } = readDishForm(formWith({ name: 'Carbonara', category: 'FIR', price: 'abc' }));
	expect(body).toBeNull();
	expect(values.name).toBe('Carbonara');
	expect(values.price).toBe('abc');
});

// i campi mancanti diventano stringhe vuote
test('missing fields become empty strings', () => {
	expect(readDishForm(new FormData())).toEqual({
		values: { name: '', category: '', price: '', available: false },
		body: null
	});
});