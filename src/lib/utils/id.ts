import { error } from '@sveltejs/kit';

// controlla che l'id arrivato dal browser sia davvero un numero, prima di usarlo per chiamare Django
// se va bene restituisce il numero: "5"->5 altrimenti 404
export function parseId(value: unknown): number {
	if (typeof value !== 'string' || !/^[1-9]\d{0,14}$/.test(value)) {
		error(404, 'Item not found.');
	}
	return Number(value);
}