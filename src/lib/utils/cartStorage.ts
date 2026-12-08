/* Salva nel local storage del browser il carrello temporaneo di orgni ordine fino al logout dell'utente */

export type CartLine = { dish: number; quantity: number };

const PREFIX = 'safeserve-cart-';
const key = (order: number) => `${PREFIX}${order}`;

// localStorage se il browser lo permette, altrimenti undefined (anche sul server, dove non esiste)
export function browserStorage(): Storage | undefined {
	try {
		return globalThis.localStorage;
	} catch {
		return undefined;
	}
}

// legge il carrello salvato di un ordine
// maxFor(dish) dice quanti se ne possono ancora aggiungere di quel piatto: 0 se non è più ordinabile
// (eliminato, non disponibile o già a 50 nell'ordine). Le righe malformate o non più valide vengono scartate.
export function loadCart(
	storage: Storage | undefined,
	order: number,
	maxFor: (dish: number) => number
): CartLine[] {
	try {
		const parsed: unknown = JSON.parse(storage?.getItem(key(order)) ?? '[]');
		if (!Array.isArray(parsed)) return [];
		return parsed
			.filter(
				(line): line is CartLine =>
					Number.isInteger(line?.dish) && Number.isInteger(line?.quantity) && line.quantity > 0
			)
			.map((line) => ({ dish: line.dish, quantity: Math.min(line.quantity, maxFor(line.dish)) }))
			.filter((line) => line.quantity > 0);
	} catch {
		return [];
	}
}

// salva il carrello di un ordine; un carrello vuoto viene cancellato
export function saveCart(storage: Storage | undefined, order: number, lines: CartLine[]): void {
	try {
		if (lines.length > 0) storage?.setItem(key(order), JSON.stringify(lines));
		else storage?.removeItem(key(order));
	} catch {
		// memoria piena o bloccata: il carrello resta solo nella pagina
	}
}

// cancella i carrelli temporanei di tutti gli ordini (es. al logout, su un dispositivo condiviso)
// tocca solo le chiavi dei carrelli: gli ordini salvati in Django non c'entrano
export function clearAllCarts(storage: Storage | undefined): void {
	try {
		if (!storage) return;
		const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i));
		for (const name of keys) {
			if (name?.startsWith(PREFIX)) storage.removeItem(name);
		}
	} catch {
		// memoria bloccata: non c'è niente da cancellare
	}
}
