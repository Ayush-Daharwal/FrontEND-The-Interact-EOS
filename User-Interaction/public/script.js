const $ = s => document.querySelector(s);

// Countdown to the next 8:00 AM IST (= 02:30 UTC)
function tick() {
  const n = new Date(), t = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 2, 30));
  if (t <= n) t.setUTCDate(t.getUTCDate() + 1);
  const s = Math.floor((t - n) / 1000), p = x => String(x).padStart(2, '0');
  $('#count').textContent = `${p(s / 3600 | 0)}:${p(s % 3600 / 60 | 0)}:${p(s % 60)}`;
}
setInterval(tick, 1000); tick();

document.querySelectorAll('[data-modal]').forEach(a =>
  a.addEventListener('click', e => { e.preventDefault(); $('#' + a.dataset.modal).showModal(); }));

const say = (text, ok) => { const m = $('#msg'); m.textContent = text; m.className = ok ? 'ok' : 'err'; };
const valid = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

$('#form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, email = f.email.value.trim();
  if (!f.name.value.trim() || !valid(email)) return say('Enter your name and a valid email address.');
  if (!f.consent.checked) return say('Please tick the consent box to subscribe.');
  $('#go').disabled = true; say('Sending your confirmation email...', true);
  try {
    const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: f.name.value, email, consent: true, website: f.website.value }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.');
    f.reset(); say('Almost done. Open the email we just sent (check spam too) and click the confirm button. Issues start only after you confirm.', true);
  } catch (err) { say(err.message); }
  $('#go').disabled = false;
});

// Brevo redirects here after the confirmation click: /?confirmed=1
if (new URLSearchParams(location.search).get('confirmed')) {
  $('#nt').textContent = 'You are confirmed. Welcome.';
  $('#nx').textContent = 'Your first issue arrives at the next 8:00 AM IST. Every issue has an unsubscribe link if you ever want to leave.';
  $('#notice').hidden = false; $('#notice').scrollIntoView({ behavior: 'smooth', block: 'center' });
  history.replaceState(null, '', location.pathname);
}
