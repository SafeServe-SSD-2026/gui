import { request } from '#lib/api/client.server.ts';
import type { CurrentUser, Role, User } from '#lib/dto/index.ts';
import type { LayoutServerLoad } from './$types';

// Django dà la lista dei gruppi (es. ["waiters", "managers"]): per la top bar basta il ruolo più alto
function mainRole(roles: CurrentUser['roles'] | undefined): Role | null {
	if (roles?.includes('managers')) return 'manager';
	if (roles?.includes('waiters')) return 'waiter';
	return null;
}

// gira per ogni pagina: dice al layout se l'utente è loggato e, se sì, chi è e che ruolo ha
// il token NON viene mai restituito, così non arriva al browser
export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.token) return { loggedIn: false, user: null };

	// se Django non riconosce il token la pagina si carica lo stesso, solo senza nome nella top bar
	const response = await request('auth/user/', { token: locals.token });
	if (!response.ok) return { loggedIn: true, user: null };

	const data: CurrentUser = await response.json();
	// teniamo solo i campi che servono: email, nome e cognome non arrivano al browser
	const user: User = { username: data.username, role: mainRole(data.roles) };
	return { loggedIn: true, user };
};
