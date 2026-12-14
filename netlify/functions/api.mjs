import { getStore } from '@netlify/blobs';
import { handle } from '../lib/core.mjs';
export default async (req, context) => {
  try {
    return await handle(req, getStore({ name: 'sport-bar-paradise', consistency: 'strong' }), process.env, context.ip);
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'Error del servidor' }, { status: 500 });
  }
};
export const config = { path: '/api/*' };
