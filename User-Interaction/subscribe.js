// Netlify Function: starts Brevo's double opt-in. Brevo emails the confirmation link and only
// adds the person to your list after they click it, then redirects them to BREVO_CONFIRM_REDIRECT_URL.
const { BREVO_API_KEY: KEY, BREVO_LIST_ID: LIST, BREVO_DOI_TEMPLATE_ID: TPL, BREVO_CONFIRM_REDIRECT_URL: REDIR } = process.env;
const out = (c, o) => ({ statusCode: c, headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

exports.handler = async ev => {
  if (ev.httpMethod !== 'POST') return out(405, { error: 'Method not allowed' });
  let d; try { d = JSON.parse(ev.body); } catch { return out(400, { error: 'Bad request' }); }
  if (d.website) return out(200, { ok: true }); // honeypot: bots fill this hidden field
  const email = String(d.email || '').trim().toLowerCase();
  const [first, ...rest] = String(d.name || '').trim().slice(0, 60).split(/\s+/);
  if (!EMAIL.test(email) || !first || d.consent !== true)
    return out(400, { error: 'Enter your name, a valid email and accept the consent box.' });
  if (![KEY, LIST, TPL, REDIR].every(Boolean)) { console.error('Missing Netlify env vars'); return out(500, { error: 'Server is not configured yet.' }); }
  try {
    const r = await fetch('https://api.brevo.com/v3/contacts/doubleOptinConfirmation', {
      method: 'POST',
      headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ email, attributes: { FNAME: first, LNAME: rest.join(' ') },
        includeListIds: [Number(LIST)], templateId: Number(TPL), redirectionUrl: REDIR })
    });
    if (r.ok) return out(200, { ok: true });
    console.error('Brevo', r.status, await r.text());
    return out(400, { error: "We couldn't start your subscription. If you already subscribed, you're all set." });
  } catch (e) { console.error(e); return out(500, { error: 'Server error. Please try again later.' }); }
};
