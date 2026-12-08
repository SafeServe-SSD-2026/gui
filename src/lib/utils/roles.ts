import { error } from '@sveltejs/kit';
import type { User } from '#lib/dto/index.ts';

// le regole sono quelle di permissions.py in Django (solo per mostrare bottoni che l'utente può usare in base al suo ruolo):
// - piatti e tavoli: i camerieri possono solo guardarli, crearli/modificarli/eliminarli è da manager
// - ordini: i camerieri possono aprirli e modificarli, ma solo i manager possono eliminarli
// - righe degli ordini: tutti e due possono fare tutto
export function isManager(user: User | null | undefined): boolean {
	return user?.role === 'manager';
}

// per le pagine riservate ai manager (es. nuovo piatto): chi non è manager riceve 403
// parent() restituisce i dati del layout, dove c'è l'utente con il suo ruolo
export async function requireManager(parent: () => Promise<{ user: User | null }>): Promise<void> {
	const { user } = await parent();
	if (!isManager(user)) error(403, 'Only managers can do this.');
}
