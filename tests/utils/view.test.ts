import { expect, test } from 'vitest';
import { readView } from '../../src/lib/utils/view.ts';

// griglia di default, lista solo con ?view=list
test.each([
	['', 'grid'],
	['?view=grid', 'grid'],
	['?view=list', 'list'],
	['?view=xxx', 'grid'],
	['?category=DES&view=list', 'list']
])('%s is the %s view', (query, view) => {
	expect(readView(new URL(`http://localhost/x${query}`))).toBe(view);
});
