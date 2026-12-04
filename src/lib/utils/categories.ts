import type { Category } from '#lib/dto/index.ts';

// codice usato da Django → nome mostrato nella pagina
export const categories: Record<Category, string> = {
	APP: 'Appetizers',
	FIR: 'First courses',
	MAI: 'Main courses',
	DES: 'Desserts',
	DRI: 'Drinks'
};

export function isCategory(value: string | null): value is Category {
	return value !== null && Object.hasOwn(categories, value);
}