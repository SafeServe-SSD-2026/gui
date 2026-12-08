import { expect, test } from 'vitest';
import { isManager, requireManager } from '../../src/lib/utils/roles.ts';

// solo un manager risulta manager
test.each([
	[{ username: 'm', role: 'manager' }, true],
	[{ username: 'w', role: 'waiter' }, false],
	[{ username: 'x', role: null }, false],
	[null, false]
] as const)('isManager(%j) is %s', (user, expected) => {
	expect(isManager(user)).toBe(expected);
});

// requireManager fa passare i manager e dà 403 ai camerieri
test('requireManager lets managers in and gives 403 to waiters', async () => {
	await expect(requireManager(async () => ({ user: { username: 'm', role: 'manager' } }))).resolves.toBeUndefined();
	await expect(requireManager(async () => ({ user: { username: 'w', role: 'waiter' } }))).rejects.toMatchObject({
		status: 403
	});
});
