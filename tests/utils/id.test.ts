import { expect, test } from 'vitest';
import { parseId } from '#lib/utils/id.ts';

// accetta interi positivi
test('parseId accepts positive integers', () => {
	expect(parseId('1')).toBe(1);
	expect(parseId('42')).toBe(42);
});

// rifiuta valori non validi o manipolati con 404
test.each([null, undefined, 5, '', '0', '-1', '1.5', 'abc', '1 ', '1/../2', '../tables', '1?x=1'])(
	'parseId rejects %j with a 404',
	(value) => {
		expect(() => parseId(value)).toThrow(expect.objectContaining({ status: 404 }));
	}
);