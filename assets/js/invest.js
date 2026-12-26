(() => {
  const t = key => window.NapellI18n ? window.NapellI18n.t(key) : key;
  const params = new URLSearchParams(location.search);
  let nextPath = params.get('next') || '/overview.html';
  if (!nextPath.startsWith('/') || nextPath.startsWith('//')) nextPath = '/overview.html';

  const form = document.getElementById('investor-form');
  const status = document.getElementById('form-status');
  const button = document.getElementById('submit-lead');
  const cloudHost = /(^|\.)github\.io$/.test(location.hostname);
  let cloud;
  let lastMessage = null;

  function message(el, text, type = '') {
    if (!el) return;
    if (el === status) lastMessage = { text, type };
    el.textContent = t(text);
    el.className = `form-status ${type}`;
  }

  document.addEventListener('napell:language', () => {
    if (lastMessage) message(status, lastMessage.text, lastMessage.type);
    renderErrorBanner();
  });

  function renderErrorBanner() {
    const banner = document.getElementById('login-banner');
    if (!banner) return;
    const err = params.get('error');
    if (err === 'magic_invalid') {
      banner.textContent = t('This sign-in link is invalid, already used, or expired. Sign in with your access code below or request a new link.');
      banner.className = 'notice error-notice';
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }
  renderErrorBanner();

  async function saveToCloud(lead) {
    if (!window.WorkBuddyCloud || !window.NAPELLOS_CLOUD) throw new Error('Secure form service did not load. Check your connection and try again.');
    if (!cloud) cloud = WorkBuddyCloud.createWorkBuddyCloud({
      endpoint: NAPELLOS_CLOUD.endpoint,
      oauthRelayBaseUrl: NAPELLOS_CLOUD.oauthRelayBaseUrl,
      publishableKey: NAPELLOS_CLOUD.publishableKey
    });
    const { error } = await cloud.database.from('investor_leads').insert({ ...lead, source: 'napellos.cn' });
    if (error) throw new Error('The request could not be saved. Please try again later.');
  }

  if (form) {
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const data = new FormData(form);
      const lead = {
        name: String(data.get('name') || '').trim(),
        email: String(data.get('email') || '').trim(),
        organization: String(data.get('organization') || '').trim() || null,
        interest: String(data.get('interest') || ''),
        message: String(data.get('message') || '').trim() || null,
        source: location.hostname || 'web'
      };
      if (lead.name.length < 2 || lead.name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email) || !lead.interest) {
        message(status, 'Enter a valid name, work email and area of interest.', 'error');
        return;
      }
      button.disabled = true;
      message(status, 'Saving your request…');
      try {
        if (cloudHost) {
          await saveToCloud(lead);
          message(status, 'Request saved. Once approved, the team will send your personal access code and sign-in link.', 'success');
        } else {
          const response = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(lead) });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || 'The request could not be saved. Please try again later.');
          message(status, 'Request received. Once approved, the team will send your personal access code and sign-in link.', 'success');
        }
        form.reset();
      } catch (error) {
        message(status, error.message || 'Submission failed. Please try again.', 'error');
      } finally {
        button.disabled = false;
      }
    });
  }

  const loginForm = document.getElementById('login-form');
  const loginStatus = document.getElementById('login-status');
  const loginButton = document.getElementById('login-btn');
  const staticNotice = document.getElementById('static-login-note');
  const nodeLink = document.getElementById('open-node-login');

  if (window.NAPELL_BACKEND) {
    window.NAPELL_BACKEND.then(backend => {
      if (!backend.isNode) {
        if (staticNotice) staticNotice.hidden = false;
        if (nodeLink) {
          const cfg = window.NAPELL_APP_CONFIG;
          nodeLink.href = `${cfg.nodeOrigin}/invest.html?sharecode=${encodeURIComponent(cfg.shareCode)}&next=${encodeURIComponent(nextPath)}#signin`;
        }
      } else {
        checkExistingSession();
      }
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async event => {
      event.preventDefault();
      const data = new FormData(loginForm);
      const email = String(data.get('email') || '').trim();
      const code = String(data.get('code') || '').trim();
      if (!email || !code) { message(loginStatus, 'Enter your approved email and access code.', 'error'); return; }
      loginButton.disabled = true;
      message(loginStatus, 'Signing in…');
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ email, code })
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(result.error || 'Invalid email or access code.');
        message(loginStatus, 'Signed in. Redirecting to the investor platform…', 'success');
        location.href = nextPath;
      } catch (error) {
        message(loginStatus, error.message || 'Invalid email or access code.', 'error');
        loginButton.disabled = false;
      }
    });
  }

  async function checkExistingSession() {
    try {
      const res = await fetch('/api/me', { headers: { Accept: 'application/json' }, cache: 'no-store' });
      if (!res.ok) return;
      const { user } = await res.json();
      if (user) renderSessionPanel(user);
    } catch (_) {}
  }

  function renderSessionPanel(user) {
    const panel = document.getElementById('session-panel');
    if (!panel) return;
    panel.hidden = false;
    document.getElementById('session-email').textContent = user.email;
    document.getElementById('session-tier').textContent = user.tier === 'data_room' ? 'Tier 2 · NDA data room' : 'Tier 1 · Approved investor';
    document.getElementById('session-nda').textContent = user.ndaAccepted ? 'Data room terms accepted' : 'NDA terms not yet signed';
    window.NapellI18n?.apply();
    const outBtn = document.getElementById('panel-logout');
    if (outBtn && !outBtn.dataset.bound) {
      outBtn.dataset.bound = '1';
      outBtn.addEventListener('click', async () => {
        await fetch('/api/logout', { method: 'POST' });
        location.reload();
      });
    }
  }
})();
