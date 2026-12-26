(() => {
  async function init() {
    let user;
    try {
      const res = await fetch('/api/me', { headers: { Accept: 'application/json' }, cache: 'no-store' });
      if (!res.ok) throw new Error('Session expired');
      user = (await res.json()).user;
      if (!user) throw new Error('Not signed in');
    } catch (_) {
      location.href = `/invest.html?next=${encodeURIComponent(location.pathname)}`;
      return;
    }

    const stamp = `${user.email} · ${new Date().toISOString().slice(0, 10)}`;
    const wm = document.createElement('div');
    wm.className = 'member-watermark';
    wm.setAttribute('aria-hidden', 'true');
    wm.setAttribute('data-i18n-skip', '');
    for (let i = 0; i < 36; i++) {
      const span = document.createElement('span');
      span.textContent = stamp;
      wm.appendChild(span);
    }
    document.body.appendChild(wm);

    const chip = document.createElement('div');
    chip.className = 'member-chip';
    const label = document.createElement('span');
    label.setAttribute('data-i18n-skip', '');
    label.textContent = `${user.email} · ${user.tier === 'data_room' ? 'Tier 2' : 'Tier 1'}`;
    const accountLink = document.createElement('a');
    accountLink.href = '/invest.html#session';
    accountLink.textContent = 'Account';
    const outBtn = document.createElement('button');
    outBtn.type = 'button';
    outBtn.textContent = 'Sign out';
    chip.append(label, accountLink, outBtn);
    document.body.appendChild(chip);
    window.NapellI18n?.apply();

    outBtn.addEventListener('click', async () => {
      await fetch('/api/logout', { method: 'POST' });
      location.href = '/';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
