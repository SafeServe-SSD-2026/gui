import { expect, test } from 'vitest';
import { isCategory } from '#lib/utils/categories.ts';

// le categorie valide sono riconosciute
test.each(['APP', 'FIR', 'MAI', 'DES', 'DRI'])('%s is a category', (value) => {
	expect(isCategory(value)).toBe(true);
});

// valori non validi (anche toString) non sono categorie
test.each([null, '', 'xxx', 'des', 'toString'])('%j is not a category', (value) => {
	expect(isCategory(value)).toBe(false);
});