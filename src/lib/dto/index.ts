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

export type Role = 'manager' | 'waiter';

// la risposta di auth/user/: roles sono i gruppi operativi dell'utente
export interface CurrentUser {
	username: string;
	roles: ('waiters' | 'managers')[];
}

// l'utente vede il ruolo più alto
export interface User {
	username: string;
	role: Role | null;
}
