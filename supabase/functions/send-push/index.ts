// KS System: sender push-notifikationer, når der er skrevet en besked.
// Appen kalder funktionen lige efter, at beskeden er gemt. Funktionen slår selv beskeden op,
// så man kun kan sende besked om noget, man selv har skrevet, og kun til dem, der må se det.
import { createClient } from 'npm:@supabase/supabase-js@2';

const APP = 'https://moumou2620.github.io/Ks-System/';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
// Kun de rigtige push-tjenester (Google, Apple, Mozilla, Microsoft)
const TJENESTER = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

// ── KRYPTERING START (RFC 8291 + RFC 8292) ──
const enc = new TextEncoder();
const EC = { name: 'ECDH', namedCurve: 'P-256' };
const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fraB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const saml = (...d) => {
  const ud = new Uint8Array(d.reduce((n, x) => n + x.length, 0));
  let i = 0;
  for (const x of d) { ud.set(x, i); i += x.length; }
  return ud;
};
async function hkdf(salt, ikm, info, n) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, n * 8));
}
async function krypter(tekst, p256dh, auth, par, salt) {
  par = par || await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  salt = salt || crypto.getRandomValues(new Uint8Array(16));
  const modt = fraB64u(p256dh);
  const mig = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const pub = await crypto.subtle.importKey('raw', modt, EC, false, []);
  const delt = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, par.privateKey, 256));
  const ikm = await hkdf(fraB64u(auth), delt, saml(enc.encode('WebPush: info\0'), modt, mig), 32);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, saml(enc.encode(tekst), new Uint8Array([2]))));
  return saml(salt, new Uint8Array([0, 0, 16, 0, mig.length]), mig, c);
}
async function vapid(endpoint, nk) {
  const del = (o) => b64u(enc.encode(JSON.stringify(o)));
  const t = del({ typ: 'JWT', alg: 'ES256' }) + '.' +
    del({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: APP });
  const k = await crypto.subtle.importKey('jwk', nk.privat, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const s = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(t));
  return `vapid t=${t}.${b64u(s)}, k=${nk.offentlig}`;
}
async function nytNoeglepar() {
  const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const { kty, crv, x, y, d } = await crypto.subtle.exportKey('jwk', p.privateKey);
  return { offentlig: b64u(await crypto.subtle.exportKey('raw', p.publicKey)), privat: { kty, crv, x, y, d } };
}
// ── KRYPTERING SLUT ──

// Supabase lægger selv nøglen her; nyere projekter bruger SUPABASE_SECRET_KEYS
const HEMMELIG = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default;
const db = createClient(Deno.env.get('SUPABASE_URL'), HEMMELIG, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const tjek = (r) => { if (r.error) throw new Error(r.error.message); return r.data; };
const svar = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function noegler() {
  const hent = async () => tjek(await db.from('push_noegler').select('offentlig,privat').eq('id', 1).maybeSingle());
  const n = await hent();
  if (n) return n;
  tjek(await db.from('push_noegler').upsert({ id: 1, ...(await nytNoeglepar()) }, { onConflict: 'id', ignoreDuplicates: true }));
  return await hent();
}

async function sendTil(e, tekst, nk) {
  const u = new URL(e.endpoint);
  if (u.protocol !== 'https:' || !TJENESTER.test(u.hostname)) return false;
  const r = await fetch(e.endpoint, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: await vapid(e.endpoint, nk),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '86400',
      Urgency: 'high',
    },
    body: await krypter(tekst, e.p256dh, e.auth),
  });
  // Appen er slettet, eller notifikationer er slået fra på enheden
  if (r.status === 404 || r.status === 410) tjek(await db.from('push_enheder').delete().eq('endpoint', e.endpoint));
  else if (!r.ok) console.error('push afvist', u.hostname, r.status, await r.text());
  return r.ok;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    // Loginbeviset ligger i selve kaldet, da Supabase' egen port kun er sikker på at kende den gamle type
    const { type, id, token } = await req.json();
    const { data: { user } } = token ? await db.auth.getUser(String(token)) : { data: { user: null } };
    if (!user) return svar({ fejl: 'Ikke logget ind' }, 401);

    const nk = await noegler();
    if (type === 'noegle') return svar({ noegle: nk.offentlig });
    if ((type !== 'direct' && type !== 'project') || !id) return svar({ fejl: 'Forkert kald' }, 400);

    const direkte = type === 'direct';
    const m = tjek(await db.from(direkte ? 'direct_messages' : 'project_messages').select('*').eq('id', id).maybeSingle());
    if (!m || m.sender_id !== user.id) return svar({ fejl: 'Beskeden findes ikke' }, 404);
    if (Date.now() - new Date(m.created_at).getTime() > 10 * 60000) return svar({ sendt: 0 });

    const ny = await db.from('push_sendt').insert({ besked: `${type}:${id}` });
    if (ny.error?.code === '23505') return svar({ sendt: 0 });
    tjek(ny);
    await db.from('push_sendt').delete().lt('sendt', new Date(Date.now() - 86400000).toISOString());

    const fra = tjek(await db.from('profiles').select('display_name').eq('id', user.id).maybeSingle())?.display_name || 'En bruger';
    let til = [m.receiver_id], titel = fra;
    if (!direkte) {
      const p = tjek(await db.from('projects').select('navn').eq('id', m.project_id).maybeSingle());
      const adg = tjek(await db.from('project_access').select('user_id').eq('project_id', m.project_id));
      const adm = tjek(await db.from('profiles').select('id').eq('role', 'admin'));
      til = [...adg.map((a) => a.user_id), ...adm.map((a) => a.id)];
      titel = `${fra} · ${p?.navn || 'Projekt'}`;
    }
    til = [...new Set(til)].filter((x) => x && x !== user.id);
    if (!til.length) return svar({ sendt: 0 });

    const enheder = tjek(await db.from('push_enheder').select('endpoint,p256dh,auth').in('user_id', til));
    const tekst = JSON.stringify({
      titel: titel.slice(0, 120),
      tekst: m.message ? [...m.message].slice(0, 180).join('') : '📷 Billede',
      type,
      id: direkte ? m.sender_id : m.project_id,
      besked: `${type}:${id}`,
    });
    const res = await Promise.allSettled(enheder.map((e) => sendTil(e, tekst, nk)));
    res.forEach((r) => { if (r.status === 'rejected') console.error('push fejlede', String(r.reason)); });
    return svar({ sendt: res.filter((r) => r.status === 'fulfilled' && r.value).length, enheder: enheder.length });
  } catch (e) {
    console.error(e);
    return svar({ fejl: 'Notifikationen kunne ikke sendes' }, 500);
  }
});
