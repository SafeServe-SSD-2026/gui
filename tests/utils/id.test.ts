import { expect, test } from 'vitest';
import { parseId } from '#lib/utils/id.ts';

test('parseId accepts positive integers', () => {
	expect(parseId('1')).toBe(1);
	expect(parseId('42')).toBe(42);
});

// gli ultimi sono tentativi di farci chiamare un altro indirizzo di Django
test.each([null, undefined, 5, '', '0', '-1', '1.5', 'abc', '1 ', '1/../2', '../tables', '1?x=1'])(
	'parseId rejects %j with a 404',
	(value) => {
		// eseguendo parseId deve lanciare un errore che contiene status: 404
		expect(() => parseId(value)).toThrow(expect.objectContaining({ status: 404 }));
	}
);