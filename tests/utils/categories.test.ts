import { expect, test } from 'vitest';
import { isCategory } from '#lib/utils/categories.ts';

test.each(['APP', 'FIR', 'MAI', 'DES', 'DRI'])('%s is a category', (value) => {
	expect(isCategory(value)).toBe(true);
});

// toString esiste in ogni oggetto JavaScript, ma non è una categoria
test.each([null, '', 'xxx', 'des', 'toString'])('%j is not a category', (value) => {
	expect(isCategory(value)).toBe(false);
});