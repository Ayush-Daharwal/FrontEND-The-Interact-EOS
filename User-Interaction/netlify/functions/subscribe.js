// Google sign-in proves the person owns the email. We then add them to the Brevo list,
// send an info-only confirmation email, and ask GitHub Actions to send them the latest issue.
const { BREVO_API_KEY: KEY, BREVO_LIST_ID: LIST, GOOGLE_CLIENT_ID: GID, SENDER_EMAIL, SENDER_NAME = 'The Interact EOS',
  GITHUB_TOKEN: GH, GITHUB_REPO: REPO } = process.env;
const out = (c, o) => ({ statusCode: c, headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) });
const brevo = (path, method = 'GET', body) => fetch('https://api.brevo.com/v3' + path, { method,
  headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' }, body: body && JSON.stringify(body) });
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

exports.handler = async ev => {
  if (ev.httpMethod !== 'POST') return out(405, { error: 'Method not allowed' });
  let d; try { d = JSON.parse(ev.body); } catch { return out(400, { error: 'Bad request' }); }
  if (d.consent !== true || !d.credential) return out(400, { error: 'Please tick the consent box and sign in with Google.' });
  if (![KEY, LIST, GID, SENDER_EMAIL].every(Boolean)) { console.error('Missing env vars'); return out(500, { error: 'Server is not configured yet.' }); }
  try {
    const g = await (await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(d.credential))).json();
    if (g.aud !== GID || g.email_verified !== 'true' || !g.email) return out(401, { error: 'Google sign-in could not be verified. Please try again.' });
    const email = g.email.toLowerCase(), first = g.given_name || g.name || 'there', last = g.family_name || '';

    const cur = await brevo('/contacts/' + encodeURIComponent(email));
    if (cur.ok) { const c = await cur.json(); if ((c.listIds || []).includes(Number(LIST)) && !c.emailBlacklisted) return out(200, { ok: true, already: true, name: first }); }

    const r = await brevo('/contacts', 'POST', { email, attributes: { FNAME: first, LNAME: last }, listIds: [Number(LIST)], emailBlacklisted: false, updateEnabled: true });
    if (!r.ok) throw new Error('brevo ' + r.status + ' ' + await r.text());

    const confirmation = await brevo('/smtp/email', 'POST', { sender: { name: SENDER_NAME, email: SENDER_EMAIL }, to: [{ email }], subject: 'Your subscription is confirmed',
      htmlContent: `<p>Hi ${esc(first)},</p><p>You are now subscribed to The Interact EOS. Scheduled issues are delivered at 8:00 AM IST.</p><p>You can unsubscribe anytime using the link at the bottom of any issue.</p>` });
    if (!confirmation.ok) throw new Error('Brevo could not send the subscription confirmation.');

    if (GH && REPO) {
      const x = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/send-latest.yml/dispatches`, { method: 'POST',
        headers: { authorization: 'Bearer ' + GH, accept: 'application/vnd.github+json', 'content-type': 'application/json' },
        body: JSON.stringify({ ref: 'main', inputs: { email } }) });
      if (!x.ok) console.error('GitHub dispatch failed', x.status, await x.text());
    }
    return out(200, { ok: true, name: first });
  } catch (e) { console.error(e); return out(500, { error: 'Server error. Please try again later.' }); }
};