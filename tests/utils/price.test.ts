import { describe, expect, test } from 'vitest';
import { formatPrice, parsePrice, priceToInput } from '#lib/utils/price.ts';

describe('parsePrice', () => {
	// legge i prezzi validi in centesimi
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

	// rifiuta i prezzi non validi
	test.each(['', 'abc', '-5', '12,505', '1000', '12,', ',50', '1e2', '12 50'])('rejects "%s"', (text) => {
		expect(parsePrice(text)).toBeNull();
	});
});

// converte i centesimi in euro per l'input
test('priceToInput writes cents as euros', () => {
	expect(priceToInput(1250)).toBe('12,50');
	expect(priceToInput(5)).toBe('0,05');
});

// parsePrice rilegge quello che scrive priceToInput
test('parsePrice reads back what priceToInput writes', () => {
	for (const cents of [1, 99, 100, 1250, 1999, 99999]) {
		expect(parsePrice(priceToInput(cents))).toBe(cents);
	}
});

// formatPrice aggiunge il simbolo dell'euro
test('formatPrice adds the euro symbol', () => {
	expect(formatPrice(1250)).toMatch(/^12,50\s€$/);
});