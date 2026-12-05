import { describe, expect, test } from 'vitest';
import { formatPrice, parsePrice, priceToInput } from '#lib/utils/price.ts';


// deve accettare quelli giusti e rifiutare quelli sbagliati
describe('parsePrice', () => {
	test.each([
		['12,50', 1250],
		['12.50', 1250],
		['12,5', 1250],
		['12', 1200],
		['0,01', 1],
		['999,99', 99999],
		[' 6 ', 600]
	])('reads "%s" as %i cents', (text, cents) => {
		expect(parsePrice(text)).toBe(cents);
	});

	test.each(['', 'abc', '-5', '12,505', '1000', '12,', ',50', '1e2', '12 50'])('rejects "%s"', (text) => {
		expect(parsePrice(text)).toBeNull();
	});
});


test('priceToInput writes cents as euros', () => {
	expect(priceToInput(1250)).toBe('12,50');
	expect(priceToInput(5)).toBe('0,05');
});

// parte da un numero, lo trasforma in testo  e poi di nuovo in numero
// 1250->"12,50"->1250
// è cio che succede quando clicchi edit, django manda 1250 priceToInput lo converte in 12,50
// poi clicchi save e torna a django con parsePrice che lo converte in 1250
test('parsePrice reads back what priceToInput writes', () => {
	for (const cents of [1, 99, 100, 1250, 1999, 99999]) {
		expect(parsePrice(priceToInput(cents))).toBe(cents);
	}
});

// se il prezzo è 1250, formatPrice lo converte in "12,50 €"
test('formatPrice adds the euro symbol', () => {
	// tra numero e simbolo c'è uno spazio speciale: \s li accetta tutti
	expect(formatPrice(1250)).toMatch(/^12,50\s€$/);
});