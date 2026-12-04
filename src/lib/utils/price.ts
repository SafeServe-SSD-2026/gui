const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });


export function formatPrice(cents: number): string {
	return euro.format(cents / 100);
}


// "12,50" → 1250. Restituisce null se il testo non è un prezzo valido
export function parsePrice(text: string): number | null {
	const match = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(text.trim());
	if (!match) return null;
	return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

// 1250 → "12,50", per riempire il campo del form
export function priceToInput(cents: number): string {
	return (cents / 100).toFixed(2).replace('.', ',');
}