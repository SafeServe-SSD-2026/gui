export type Category = 'APP' | 'FIR' | 'MAI' | 'DES' | 'DRI';

export interface Dish {
	id: number;
	name: string;
	category: Category;
	price: number; 
	available: boolean;
}

export interface Table {
	id: number;
	number: number;
}

export interface OrderItem {
	id: number;
	order: number;
	dish: number;
	dish_name: string;
	quantity: number;
}

export interface Order {
	id: number;
	table: number; 
	seats: number;
	items: OrderItem[];
	total: number; 
}