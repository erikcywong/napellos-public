(() => {
  const KEY_STORAGE = 'np_admin_key';
  const BASE_STORAGE = 'np_public_base';
  let adminKey = sessionStorage.getItem(KEY_STORAGE) || '';
  let lastCredentials = null;
  let lastData = null;

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const t = s => window.NapellI18n ? window.NapellI18n.t(s) : s;
  const apply = () => window.NapellI18n?.apply();

  async function api(path, method = 'GET', body) {
    const res = await fetch(path, {
      method,
      headers: { 'X-Admin-Key': adminKey, ...(body ? { 'Content-Type': 'application/json' } : {}), Accept: 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.error || `Request failed (${res.status})`); }
    return res.json();
  }

  async function unlock() {
    const res = await fetch('/api/admin/overview', { headers: { 'X-Admin-Key': adminKey, Accept: 'application/json' } });
    if (!res.ok) {
      sessionStorage.removeItem(KEY_STORAGE);
      adminKey = '';
      $('unlock-card').hidden = false;
      $('console').hidden = true;
      $('unlock-status').textContent = 'Invalid admin key or server does not support this admin console.';
      $('unlock-status').className = 'form-status error';
      apply();
      return;
    }
    sessionStorage.setItem(KEY_STORAGE, adminKey);
    lastData = await res.json();
    $('unlock-card').hidden = true;
    $('console').hidden = false;
    if (!$('public-base').value) $('public-base').value = localStorage.getItem(BASE_STORAGE) || location.origin;
    render();
  }

  function render() {
    const d = lastData;
    $('admin-stats').innerHTML = [
      [d.stats.pending, 'Pending requests'],
      [d.stats.approved, 'Approved members'],
      [d.stats.dataRoom, 'Data room tier'],
      [d.stats.total, 'Total records']
    ].map(([v, label]) => `<div class="card metric"><strong>${esc(v)}</strong><b>${esc(label)}</b></div>`).join('');

    $('mail-status').textContent = d.emailConfigured ? 'Auto-email enabled' : 'Manual copy invite (auto-email off)';

    const pending = d.members.filter(m => m.status === 'pending' || m.status === 'rejected');
    $('pending-list').innerHTML = pending.length ? pending.map(m => {
      const lead = d.leads.find(l => l.email.toLowerCase() === m.email.toLowerCase());
      return `<div class="card"><div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap"><div><strong dir="ltr">${esc(m.name || m.email)}</strong> <span class="muted small" dir="ltr">&lt;${esc(m.email)}&gt;</span>${m.organization ? `<div class="small muted">${esc(m.organization)}</div>` : ''}${m.interest ? `<div class="small" style="margin-top:4px">${esc(m.interest)}</div>` : ''}${lead?.message ? `<p class="small muted" style="margin:8px 0 0">${esc(lead.message)}</p>` : ''}</div><div class="small muted">${esc(m.status)}</div></div><div class="hero-actions" style="margin-top:14px;flex-wrap:wrap"><button class="btn" data-action="approve" data-tier="investor" data-email="${esc(m.email)}">Approve · Tier 1</button><button class="btn secondary" data-action="approve" data-tier="data_room" data-email="${esc(m.email)}">Approve · Tier 2</button>${m.status !== 'rejected' ? `<button class="btn secondary" data-action="reject" data-email="${esc(m.email)}">Reject</button>` : ''}</div></div></div>`;
    }).join('') : `<p class="muted small">No pending requests.</p>`;

    const members = d.members.filter(m => m.status !== 'pending');
    $('members-body').innerHTML = members.length ? members.map(m => `<tr>
      <td><strong>${esc(m.name || '—')}</strong><br><span class="small muted" dir="ltr">${esc(m.email)}</span></td>
      <td><span class="tag">${esc(m.status)}</span></td>
      <td><select data-tier-for="${esc(m.email)}" style="background:var(--panel-2);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:6px"><option value="investor" ${m.tier === 'investor' ? 'selected' : ''}>Tier 1</option><option value="data_room" ${m.tier === 'data_room' ? 'selected' : ''}>Tier 2 (NDA)</option></select></td>
      <td class="small">${m.ndaAccepted ? `<span style="color:var(--teal)">✓ ${esc((m.ndaAcceptedAt || '').slice(0, 10))}</span>` : '—'}</td>
      <td class="small muted">${m.lastLoginAt ? esc(m.lastLoginAt.slice(0, 16).replace('T', ' ')) : '—'}</td>
      <td><div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn secondary" style="padding:6px 10px;font-size:12px" data-action="reset_code" data-email="${esc(m.email)}">New code</button>
        ${m.status === 'approved' ? `<button class="btn secondary" style="padding:6px 10px;font-size:12px;color:var(--danger)" data-action="revoke" data-email="${esc(m.email)}">Revoke</button>` : `<button class="btn secondary" style="padding:6px 10px;font-size:12px" data-action="reactivate" data-email="${esc(m.email)}">Reactivate</button>`}
        ${m.ndaAccepted ? `<button class="btn secondary" style="padding:6px 10px;font-size:12px" data-action="clear_nda" data-email="${esc(m.email)}">Reset NDA</button>` : ''}
      </div></td>
    </tr>`).join('') : `<tr><td colspan="6" class="muted small">—</td></tr>`;

    $('audit-body').innerHTML = d.audit.slice(0, 100).map(a => `<tr class="small"><td class="mono muted">${esc((a.ts || '').replace('T', ' ').slice(0, 19))}</td><td>${esc(a.type)}</td><td dir="ltr">${esc(a.email || '—')}</td><td class="muted" dir="ltr">${esc(a.path || '')}</td></tr>`).join('');
    apply();
  }

  function decorateLink(url) {
    try {
      const u = new URL(url);
      if (u.hostname.endsWith('.workbuddy.host') && window.NAPELL_APP_CONFIG?.shareCode && !u.searchParams.get('sharecode')) {
        u.searchParams.set('sharecode', window.NAPELL_APP_CONFIG.shareCode);
      }
      return u.toString();
    } catch (_) { return url; }
  }

  function showCredentials(member, credentials) {
    const decorated = { ...credentials, magicUrl: decorateLink(credentials.magicUrl) };
    lastCredentials = { member, credentials: decorated };
    $('credential-box').hidden = false;
    $('cred-email').textContent = member.email;
    $('cred-code').textContent = credentials.code;
    $('cred-link').value = decorated.magicUrl;
    $('cred-status').textContent = '';
    $('credential-box').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function inviteText() {
    const { member, credentials } = lastCredentials;
    return `Hello ${member.name || ''},\n\nYour access to the NapellOS private investor platform has been approved.\n\nOption 1 — One-click sign in (single use, valid 72 hours):\n${credentials.magicUrl}\n\nOption 2 — Manual sign in:/n1. Open: ${$('public-base').value.replace(/\/$/, '')}/invest.html\n2. Email: ${member.email}\n3. Access code: ${credentials.code}\n\nYour pages are watermarked to your email for confidentiality. Please do not share your credentials.`;
  }

  $('unlock-form').addEventListener('submit', e => { e.preventDefault(); adminKey = $('admin-key').value.trim(); unlock(); });
  $('lock-btn').addEventListener('click', () => { sessionStorage.removeItem(KEY_STORAGE); adminKey = ''; location.reload(); });
  $('refresh-btn').addEventListener('click', () => unlock().catch(err => alert(err.message)));
  $('public-base').addEventListener('change', e => localStorage.setItem(BASE_STORAGE, e.target.value.trim()));
  $('dismiss-cred').addEventListener('click', () => { $('credential-box').hidden = true; lastCredentials = null; });
  $('copy-link').addEventListener('click', async () => { await navigator.clipboard.writeText(lastCredentials.credentials.magicUrl); $('cred-status').textContent = 'Link copied.'; apply(); });
  $('copy-invite').addEventListener('click', async () => { await navigator.clipboard.writeText(inviteText()); $('cred-status').textContent = 'Invite message copied.'; apply(); });

  $('export-btn').addEventListener('click', async e => {
    e.preventDefault();
    const res = await fetch('/api/admin/export', { headers: { 'X-Admin-Key': adminKey } });
    if (!res.ok) { alert('Export failed'); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `napellos-access-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  $('import-file').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    if (!confirm(t('Restore backup will replace all current members and leads. Continue?'))) return;
    try {
      const data = JSON.parse(await file.text());
      await api('/api/admin/import', 'POST', data);
      $('console-status').textContent = 'Backup restored.';
      apply();
      await unlock();
    } catch (err) { alert(err.message); }
  });

  document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const { action, email, tier } = btn.dataset;
    btn.disabled = true;
    try {
      let result;
      if (action === 'approve') result = await api('/api/admin/approve', 'POST', { email, tier, publicBaseUrl: $('public-base').value.trim(), next: '/overview.html' });
      else result = await api('/api/admin/member-action', 'POST', { email, action, tier, publicBaseUrl: $('public-base').value.trim() });
      if (result.credentials) showCredentials(result.member, result.credentials);
      await unlock();
      $('console-status').textContent = 'Saved.';
      apply();
    } catch (err) { $('console-status').textContent = err.message; }
    btn.disabled = false;
  });

  document.addEventListener('change', async e => {
    const email = e.target.dataset?.tierFor;
    if (!email) return;
    try {
      await api('/api/admin/member-action', 'POST', { email, action: 'set_tier', tier: e.target.value });
      $('console-status').textContent = 'Tier updated.';
      apply();
      await unlock();
    } catch (err) { alert(err.message); }
  });

  document.addEventListener('napell:language', () => { if (lastData && !$('console').hidden) render(); });
  if (adminKey) unlock();
})();
