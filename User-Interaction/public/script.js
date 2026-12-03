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
$('#consent').addEventListener('change', e => $('#gbtn').classList.toggle('off', !e.target.checked));

async function onGoogle(res) {
  if (!$('#consent').checked) return say('Please tick the consent box first.');
  say('Subscribing you...', true);
  try {
    const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: res.credential, consent: true }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.');
    say(d.already ? 'You are already subscribed. See you at 8:00 AM IST.'
      : `Welcome, ${d.name}! Check your inbox: a confirmation and your first issue are on the way.`, true);
  } catch (err) { say(err.message); }
}

window.addEventListener('load', async () => {
  if (!window.google) return say('Google sign-in could not load. Refresh the page and try again.');

  try {
    const response = await fetch('/api/config');
    const config = await response.json().catch(() => ({}));
    if (!response.ok || !config.googleClientId) {
      throw new Error(config.message || 'Google sign-in is unavailable.');
    }

    window.google.accounts.id.initialize({
      client_id: config.googleClientId,
      callback: onGoogle,
    });
    window.google.accounts.id.renderButton($('#gbtn'), {
      theme: 'filled_black',
      size: 'large',
      shape: 'pill',
      text: 'continue_with',
      width: 280,
    });
  } catch (error) {
    say(error instanceof Error ? error.message : 'Google sign-in is unavailable.');
  }
});