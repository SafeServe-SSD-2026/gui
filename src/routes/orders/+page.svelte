<script lang="ts">
        import { formatPrice } from '#lib/utils/price.ts';
        import type { PageProps } from './$types';

        let { data }: PageProps = $props();
</script>

<h1>Orders</h1>

<ul>
        {#each data.orders as order (order.id)}
                <li>
                        <a href="/orders/{order.id}">Table {order.tableNumber}</a>
                        <span class="muted">{order.seats} seats · {order.items.length} dishes</span>
                        <strong>{formatPrice(order.total)}</strong>
                </li>
        {:else}
                <li>No orders.</li>
        {/each}
</ul>