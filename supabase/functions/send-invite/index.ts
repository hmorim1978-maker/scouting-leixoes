// Retired. Invitations are now sent by the Owner as a personal link (see the "invite" function).
// Kept only so the old address gives a clear answer; it can be deleted in Supabase › Edge Functions.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
Deno.serve((req: Request) => (req.method === 'OPTIONS'
  ? new Response('ok', { headers: CORS })
  : new Response(JSON.stringify({ status: 'retired' }), { status: 410, headers: { ...CORS, 'Content-Type': 'application/json' } })));
