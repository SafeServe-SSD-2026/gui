export type View = 'list' | 'grid';

export function readView(url: URL): View {
	return url.searchParams.get('view') === 'list' ? 'list' : 'grid';
}
