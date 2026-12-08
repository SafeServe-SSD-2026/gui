<script lang="ts">
	import type { View } from '#lib/utils/view.ts';
	let { view, href }: { view: View; href: (view: View) => string } = $props();
</script>

<nav class="pills" aria-label="View">
	<a href={href('list')} aria-current={view === 'list' ? 'true' : undefined}>☰ List</a>
	<a href={href('grid')} aria-current={view === 'grid' ? 'true' : undefined}>▦ Grid</a>
</nav>
