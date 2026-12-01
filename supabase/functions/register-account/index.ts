import { randomInt, createHmac } from 'node:crypto';
import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
import nodemailer from 'npm:nodemailer@^9';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function reply(status: number, error?: string) {
  return Response.json(error ? { error } : { ok: true }, { status, headers: cors });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (request.method !== 'POST') return reply(405, 'method_not_allowed');

  const projectKeys = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}');
  const apiKey = request.headers.get('apikey');
  if (!apiKey || (!Object.values(projectKeys).includes(apiKey) && apiKey !== Deno.env.get('SUPABASE_ANON_KEY'))) {
    return reply(401, 'unauthorized');
  }

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
    return reply(400, 'invalid_email');
  }
  if (body.action !== 'send' && body.action !== 'create') return reply(400, 'invalid_action');

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ??
    JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default;
  if (!url || !serviceKey) return reply(503, 'unavailable');

  const client = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const digest = (value: string) => createHmac('sha256', serviceKey).update(value).digest('hex');
  const emailKey = digest(`signup-email:${email}`);
  const codeDigest = (code: string) => digest(`signup-code:${emailKey}:${code}`);

  try {
    if (body.action === 'send') {
      const host = Deno.env.get('REGISTRATION_SMTP_HOST');
      const user = Deno.env.get('REGISTRATION_SMTP_USERNAME');
      const pass = Deno.env.get('REGISTRATION_SMTP_PASSWORD');
      const from = Deno.env.get('REGISTRATION_SMTP_FROM');
      if (!host || !user || !pass || !from) return reply(503, 'unavailable');

      const code = randomInt(1_000_000).toString().padStart(6, '0');
      const { data: reserved, error } = await client.rpc('reserve_registration_code', {
        p_email_key: emailKey,
        p_code_digest: codeDigest(code),
      });
      if (error) throw new Error('registration_code_reservation_failed');
      if (!reserved) return reply(429, 'rate_limited');

      const transport = nodemailer.createTransport({
        host, port: 465, secure: true,
        auth: { user, pass },
        connectionTimeout: 8_000,
        socketTimeout: 10_000,
      });
      await transport.sendMail({
        from: { name: 'Lavish Gamers', address: from },
        to: { name: '', address: email },
        subject: 'Your Lavish Gamers verification code',
        text: `Enter ${code} in Lavish Gamers to verify your email. The code expires in 10 minutes. If you did not request it, you can ignore this email.`,
      });
      return reply(200);
    }

    const { code, password } = body;
    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return reply(400, 'invalid_code');
    if (typeof password !== 'string' || password.length < 6 || new TextEncoder().encode(password).length > 72) {
      return reply(400, 'weak_password');
    }

    const { data: verified, error } = await client.rpc('consume_registration_code', {
      p_email_key: emailKey,
      p_code_digest: codeDigest(code),
    });
    if (error) throw new Error('registration_code_check_failed');
    if (!verified) return reply(400, 'invalid_code');

    const { error: createError } = await client.auth.admin.createUser({ email, password, email_confirm: true });
    if (createError?.code === 'email_exists' || createError?.code === 'user_already_exists') {
      return reply(409, 'account_exists');
    }
    if (createError?.code === 'weak_password') return reply(400, 'weak_password');
    if (createError) throw new Error('registration_account_creation_failed');
    return reply(201);
  } catch {
    // Keep email addresses, codes, passwords, and SMTP responses out of logs.
    console.error(`Registration action failed: ${body.action}`);
    return reply(503, 'unavailable');
  }
});
