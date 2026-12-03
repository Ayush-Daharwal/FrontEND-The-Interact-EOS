const $ = s => document.querySelector(s);

// Countdown to the next 8:00 AM IST (= 02:30 UTC)
function tick() {
  const n = new Date();
  const t = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 2, 30));
  if (t <= n) t.setUTCDate(t.getUTCDate() + 1);
  const s = Math.floor((t - n) / 1000);
  const p = x => String(x).padStart(2, '0');
  $('#count').textContent = `${p(s / 3600 | 0)}:${p((s % 3600) / 60 | 0)}:${p(s % 60)}`;
}
setInterval(tick, 1000);
tick();

// Modal triggers & backdrop click-to-close
document.querySelectorAll('[data-modal]').forEach(el =>
  el.addEventListener('click', e => {
    e.preventDefault();
    $('#' + el.dataset.modal).showModal();
  })
);
document.querySelectorAll('dialog').forEach(dlg =>
  dlg.addEventListener('click', e => {
    if (e.target === dlg) dlg.close();
  })
);

const msgEl = $('#msg');
const consentEl = $('#consent');
const gwrapEl = $('#gwrap');
const gbtnEl = $('#gbtn');
const signinBox = $('#signin-box');
const subDoneBox = $('#sub-done');
const subSummary = $('#sub-summary');

let submitting = false;

const say = (text, tone = 'err') => {
  msgEl.textContent = text;
  msgEl.className = tone;
};

const getMeta = name =>
  document.querySelector(`meta[name="${name}"]`)?.getAttribute('content')?.trim() || '';

const getApiBase = override => {
  const raw = override || window.INTERACT_CONFIG?.apiBaseUrl || getMeta('api-base-url');
  return raw.replace(/\/+$/, '');
};

const decodeJwtPayload = token => {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
};

const showSubscribedState = text => {
  subSummary.textContent = text;
  signinBox.hidden = true;
  subDoneBox.hidden = false;
};

$('#reset-sub').addEventListener('click', () => {
  subDoneBox.hidden = true;
  signinBox.hidden = false;
  say('', 'info');
});

consentEl.addEventListener('change', e => {
  const checked = e.target.checked;
  gwrapEl.classList.toggle('off', !checked);
  if (checked && msgEl.className === 'err') say('', 'info');
});

gwrapEl.addEventListener('click', () => {
  if (!consentEl.checked) {
    say('Please tick the consent box above first.');
    consentEl.focus();
  }
});

// Handle query parameters from email links or Cloudflare Worker redirects
function handleRedirectNotice() {
  const params = new URLSearchParams(location.search);
  const notice = $('#notice');
  const nt = $('#nt');
  const nx = $('#nx');

  if (params.get('confirmed')) {
    nt.textContent = 'You are subscribed. Welcome.';
    nx.textContent = 'Your first issue arrives at the next 8:00 AM IST. Every issue has an unsubscribe link if you ever want to leave.';
    notice.classList.add('ok');
    notice.hidden = false;
  } else if (params.get('unsubscribed')) {
    nt.textContent = 'You are unsubscribed.';
    nx.textContent = 'Your email has been removed and you will not receive further issues.';
    notice.classList.add('ok');
    notice.hidden = false;
  } else if (params.get('error')) {
    nt.textContent = 'Something went wrong.';
    nx.textContent = params.get('error');
    notice.classList.add('err');
    notice.hidden = false;
  }

  if (!notice.hidden) {
    notice.scrollIntoView({ behavior: 'smooth', block: 'center' });
    try {
      history.replaceState(null, '', location.pathname);
    } catch {
      // file:// origins may restrict history.replaceState
    }
  }
}
handleRedirectNotice();

function renderPreviewButton(reasonText) {
  gbtnEl.textContent = '';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'g-preview';
  btn.innerHTML =
    '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">' +
    '<path fill="#EA4335" d="M9 3.48c1.69 0 2.83.73 3.48 1.34l2.54-2.48C13.46.89 11.43 0 9 0 5.48 0 2.44 2.02.96 4.96l2.91 2.26C4.6 5.05 6.62 3.48 9 3.48z"/>' +
    '<path fill="#4285F4" d="M17.64 9.2c0-.74-.06-1.28-.19-1.84H9v3.34h4.96c-.1.83-.64 2.08-1.84 2.92l2.84 2.2c1.7-1.57 2.68-3.88 2.68-6.62z"/>' +
    '<path fill="#FBBC05" d="M3.88 10.78A5.54 5.54 0 0 1 3.58 9c0-.62.11-1.22.29-1.78L.96 4.96A9.01 9.01 0 0 0 0 9c0 1.45.35 2.82.96 4.04l2.92-2.26z"/>' +
    '<path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.84-2.2c-.76.53-1.78.9-3.12.9-2.38 0-4.4-1.57-5.12-3.74L.97 13.04C2.45 15.98 5.48 18 9 18z"/>' +
    '</svg><span>Continue with Google</span>';
  btn.addEventListener('click', () => {
    if (!consentEl.checked) {
      say('Please tick the consent box above first.');
      return;
    }
    say(reasonText, 'info');
  });
  gbtnEl.appendChild(btn);
}

let activeApiBase = getApiBase();

async function onGoogle(res) {
  if (!consentEl.checked) return say('Please tick the consent box first.');
  if (submitting) return;
  if (!res?.credential) return say('Google sign-in did not return a token. Please try again.');

  const profile = decodeJwtPayload(res.credential);
  submitting = true;
  gwrapEl.classList.add('busy');
  say('Verifying your Google account and subscribing...', 'info');

  try {
    const response = await fetch(`${activeApiBase}/api/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: res.credential, consent: true }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Subscription failed (HTTP ${response.status}).`);
    }

    const name = data.name || profile?.given_name || profile?.name || 'there';
    const email = data.email || profile?.email;
    const emailNote = email ? ` (${email})` : '';

    const summary = data.already
      ? `Welcome back, ${name}${emailNote}. You are already subscribed — your next issue arrives at 8:00 AM IST.`
      : `Welcome, ${name}${emailNote}! Your email is confirmed via Google and added to the 8:00 AM IST morning brief.`;

    showSubscribedState(summary);
  } catch (err) {
    if (err instanceof TypeError) {
      const verified = profile?.email ? ` (${profile.email})` : '';
      say(`Google verified your account${verified}, but the backend /api/subscribe endpoint is not reachable yet.`);
    } else {
      say(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
  } finally {
    submitting = false;
    gwrapEl.classList.remove('busy');
  }
}

async function resolveConfig() {
  const inlineClientId = window.INTERACT_CONFIG?.googleClientId || getMeta('google-client-id');
  if (inlineClientId) {
    return { googleClientId: inlineClientId, apiBaseUrl: getApiBase() };
  }

  const response = await fetch(`${getApiBase()}/api/config`, {
    headers: { Accept: 'application/json' },
  });
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('UNAVAILABLE');
  }
  const config = await response.json();
  if (!response.ok || !config.googleClientId) {
    throw new Error(config.message || config.error || 'Google sign-in is unavailable.');
  }
  return config;
}

window.addEventListener('load', async () => {
  if (location.protocol === 'file:') {
    renderPreviewButton(
      'Local file preview: Google OAuth and /api/subscribe activate automatically when served over HTTP/HTTPS (e.g. localhost or Cloudflare Workers).'
    );
    say('Preview mode (file://) — deploy on Cloudflare Workers or serve via localhost to test live Google OAuth.', 'info');
    return;
  }

  try {
    const config = await resolveConfig();
    activeApiBase = getApiBase(config.apiBaseUrl);

    if (!window.google?.accounts?.id) {
      renderPreviewButton('Google Identity Services could not load. Check your connection and refresh the page.');
      say('Google sign-in script could not load. Refresh the page and try again.');
      return;
    }

    const buttonWidth = Math.min(280, Math.max(200, gbtnEl.clientWidth || 280));
    window.google.accounts.id.initialize({
      client_id: config.googleClientId,
      callback: onGoogle,
    });
    window.google.accounts.id.renderButton(gbtnEl, {
      theme: 'filled_black',
      size: 'large',
      shape: 'pill',
      text: 'continue_with',
      width: buttonWidth,
    });
  } catch (err) {
    const msg =
      err instanceof Error && err.message !== 'UNAVAILABLE' && !(err instanceof TypeError)
        ? err.message
        : 'Backend /api/config is not connected yet. Connect your Cloudflare Worker to enable live Google OAuth.';
    renderPreviewButton(msg);
    say(msg, 'info');
  }
});
