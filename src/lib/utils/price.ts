const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });


export function formatPrice(cents: number): string {
	return euro.format(cents / 100);
}