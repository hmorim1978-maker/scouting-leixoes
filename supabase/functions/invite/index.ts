// The invitation link. The person who received it creates their account here, without needing an email service.
//   { action: 'info',   token }                  -> { status: 'ok', email } for an open invitation
//   { action: 'accept', token, name, password }  -> creates the account (email already confirmed) for that invitation
// Public on purpose (the person has no account yet): the code in the link is the proof. Only a SHA-256 hash of the
// code is stored with the invitation, so neither the database nor anyone reading it can rebuild the link.
// The account joins the organisation when it signs in (accept_invite in the database, by its confirmed email).
import { createClient } from 'npm:@supabase/supabase-js@2.97.0';

const VALID_DAYS = 30;
const CODE = /^[A-Za-z0-9_-]{40,64}$/;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply({ status: 'method_not_allowed' }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const token = String(body.token ?? '');
    if (!CODE.test(token)) return reply({ status: 'invalid' });

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: rows, error } = await admin.from('docs').select('id,data')
      .eq('collection', 'invites').eq('data->>tokenHash', await sha256Hex(token)).limit(1);
    if (error) { console.error('invite lookup', error); return reply({ status: 'error' }, 500); }
    const inv = rows && rows[0];
    if (!inv) return reply({ status: 'invalid' });

    const data = inv.data ?? {};
    const email = String(data.email ?? '').trim().toLowerCase();
    const state = String(data.status ?? 'pending');
    if (state === 'accepted') return reply({ status: 'used', email });
    if (state !== 'pending' || !email) return reply({ status: 'invalid' });
    const issued = Date.parse(String(data.tokenAt ?? ''));
    if (!issued || Date.now() - issued > VALID_DAYS * 86400000) return reply({ status: 'expired' });

    if (body.action === 'info') return reply({ status: 'ok', email });
    if (body.action !== 'accept') return reply({ status: 'bad_request' }, 400);

    const name = String(body.name ?? '').trim().slice(0, 80);
    const password = String(body.password ?? '');
    if (!name) return reply({ status: 'name_required' });
    if (password.length < 8 || password.length > 72) return reply({ status: 'weak_password' });

    const { error: createError } = await admin.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { name },
    });
    if (createError) {
      const message = String(createError.message ?? '');
      const code = String((createError as { code?: string }).code ?? '');
      if (code === 'email_exists' || /already (been )?registered|already exists/i.test(message)) return reply({ status: 'exists', email });
      if (code === 'weak_password' || /password/i.test(message)) return reply({ status: 'weak_password' });
      console.error('invite create', createError);
      return reply({ status: 'error' }, 500);
    }
    return reply({ status: 'created', email });
  } catch (err) {
    console.error('invite', err);
    return reply({ status: 'error' }, 500);
  }
});
