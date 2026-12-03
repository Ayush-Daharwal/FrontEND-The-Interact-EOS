// Brevo webhook (event: Unsubscribed) -> info-only email telling the person they are unsubscribed.
const { BREVO_API_KEY: KEY, SENDER_EMAIL, SENDER_NAME = 'The Interact EOS', WEBHOOK_SECRET: SECRET } = process.env;
exports.handler = async ev => {
  if (ev.httpMethod !== 'POST' || !SECRET || ev.queryStringParameters?.key !== SECRET) return { statusCode: 401, body: '' };
  let b = {}; try { b = JSON.parse(ev.body); } catch {}
  console.log('Brevo webhook', JSON.stringify(b)); // check this log once to confirm the field names
  if (b.email && /unsub/i.test(String(b.event || ''))) {
    await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ sender: { name: SENDER_NAME, email: SENDER_EMAIL }, to: [{ email: b.email }], subject: 'You are unsubscribed',
        htmlContent: '<p>You have been unsubscribed from The Interact EOS and will not receive further issues. Thank you for reading.</p>' }) });
  }
  return { statusCode: 200, body: 'ok' };
};