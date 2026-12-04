import { parsePrice } from './price.ts';

// i valori come li scrive l'utente: il prezzo è un testo in euro, es. "12,50"
export interface DishFormValues {
	name: string;
	category: string;
	price: string;
	available: boolean;
}

export const INVALID_PRICE = 'Invalid price: enter it in euros, for example 12,50.';

// legge il form e prepara il corpo per Django, con il prezzo in centesimi
export function readDishForm(form: FormData) {
	const values: DishFormValues = {
		name: String(form.get('name') ?? ''),
		category: String(form.get('category') ?? ''),
		price: String(form.get('price') ?? ''),
		available: form.has('available') // una checkbox non spuntata non viene inviata
	};
	const cents = parsePrice(values.price);
	const body = cents === null ? null : { ...values, price: cents };
	return { values, body };
}