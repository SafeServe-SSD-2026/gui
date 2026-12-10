import { expect, test, vi } from 'vitest';
import { browserStorage, clearAllCarts, loadCart, saveCart } from '../../src/lib/utils/cartStorage.ts';

function fakeStorage(initial: Record<string, string> = {}) {
	const data = new Map(Object.entries(initial));
	return {
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => void data.set(key, value),
		removeItem: (key: string) => void data.delete(key),
		key: (i: number) => [...data.keys()][i] ?? null,
		get length() {
			return data.size;
		},
		data
	} as unknown as Storage & { data: Map<string, string> };
}

const anyDish = () => 50;

// un carrello salvato torna solo per lo stesso ordine
test('a saved cart comes back for the same order only', () => {
	const storage = fakeStorage();
	saveCart(storage, 5, [{ dish: 3, quantity: 2 }]);

	expect(loadCart(storage, 5, anyDish)).toEqual([{ dish: 3, quantity: 2 }]);
	expect(loadCart(storage, 6, anyDish)).toEqual([]);
});

// un carrello vuoto viene rimosso dalla memoria
test('an empty cart is removed from the storage', () => {
	const storage = fakeStorage({ 'safeserve-cart-5': '[{"dish":3,"quantity":2}]' });
	saveCart(storage, 5, []);

	expect(storage.data.has('safeserve-cart-5')).toBe(false);
});

// i piatti non più ordinabili vengono tolti o ridotti
test('dishes that can no longer be ordered are dropped or reduced', () => {
	const storage = fakeStorage({ 'safeserve-cart-5': '[{"dish":3,"quantity":2},{"dish":4,"quantity":10}]' });
	const maxFor = (dish: number) => (dish === 3 ? 0 : 3);

	expect(loadCart(storage, 5, maxFor)).toEqual([{ dish: 4, quantity: 3 }]);
});

// un carrello salvato rovinato viene ignorato, scartando le righe non valide
test.each([
	['not json', []],
	['{"dish":3}', []],
	['[{"dish":"3","quantity":2},{"dish":4,"quantity":-1},{"dish":5,"quantity":1.5},null,{"dish":6,"quantity":1}]', [{ dish: 6, quantity: 1 }]]
])('a broken saved cart %s is ignored', (saved, expected) => {
	const storage = fakeStorage({ 'safeserve-cart-5': saved });

	expect(loadCart(storage, 5, anyDish)).toEqual(expected);
});

// localStorage assente o bloccato non lancia mai errori
test('a missing or blocked storage never throws', () => {
	const blocked = {
		getItem: () => {
			throw new Error('blocked');
		},
		setItem: () => {
			throw new Error('blocked');
		},
		removeItem: () => {
			throw new Error('blocked');
		}
	} as unknown as Storage;

	expect(loadCart(undefined, 5, anyDish)).toEqual([]);
	expect(loadCart(blocked, 5, anyDish)).toEqual([]);
	expect(() => saveCart(undefined, 5, [{ dish: 3, quantity: 1 }])).not.toThrow();
	expect(() => saveCart(blocked, 5, [{ dish: 3, quantity: 1 }])).not.toThrow();
});

// browserStorage restituisce localStorage, o undefined se il browser lo blocca
test('browserStorage returns localStorage, or undefined when it is blocked', () => {
	const storage = fakeStorage();
	vi.stubGlobal('localStorage', storage);
	expect(browserStorage()).toBe(storage);

	Object.defineProperty(globalThis, 'localStorage', {
		configurable: true,
		get: () => {
			throw new Error('blocked');
		}
	});
	expect(browserStorage()).toBeUndefined();

	vi.unstubAllGlobals();
});

// clearAllCarts rimuove solo i carrelli
test('clearAllCarts removes every cart and nothing else', () => {
	const storage = fakeStorage({
		'safeserve-cart-5': '[{"dish":3,"quantity":2}]',
		'safeserve-cart-8': '[{"dish":4,"quantity":1}]',
		'something-else': 'keep me'
	});

	clearAllCarts(storage);

	expect([...storage.data.keys()]).toEqual(['something-else']);
	expect(() => clearAllCarts(undefined)).not.toThrow();
});
