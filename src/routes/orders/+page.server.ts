import { get } from '#lib/api/client.server.ts';
import type { Order, Table } from '#lib/dto/index.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
        const [orders, tables] = await Promise.all([
                get<Order[]>('restaurant/orders/', locals.token),
                get<Table[]>('restaurant/tables/', locals.token)
        ]);

        const numbers = new Map(tables.map((table) => [table.id, table.number]));

        return {
                orders: orders
                        .map((order) => ({ ...order, tableNumber: numbers.get(order.table) }))
                        .sort((a, b) => (a.tableNumber ?? 0) - (b.tableNumber ?? 0))
        };
};