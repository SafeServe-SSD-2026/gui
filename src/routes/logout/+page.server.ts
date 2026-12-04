import { redirect } from '@sveltejs/kit';
import { request } from '#lib/api/client.server.ts';
import type { Actions } from './$types';


// cancella il cookie e chiama auth/logout/ sul backend così django elimina il token dal db.
export const actions = {
	default: async ({ cookies, locals }) => {
		cookies.delete('token', { path: '/' });
		await request('auth/logout/', { method: 'POST', token: locals.token });
		redirect(303, '/login');
	}
} satisfies Actions;