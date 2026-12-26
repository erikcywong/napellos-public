// Public routing config for the static teaser mirror.
// When served by server.js, /api/health responds and all auth/data runs locally on the same origin.
window.NAPELL_APP_CONFIG = {
  nodeOrigin: 'https://napellos-investor.app.workbuddy.host',
  shareCode: 'IJ4P3SFQDV'
};

window.NAPELL_BACKEND = (async () => {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('/api/health', { cache: 'no-store', signal: controller.signal, headers: { Accept: 'application/json' } });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data && data.service === 'napellos.cn') return { isNode: true };
    }
  } catch (_) {}
  return { isNode: false };
})();

window.NAPELL_GATED_HREF = (href) => {
  const cfg = window.NAPELL_APP_CONFIG;
  const clean = href.replace(/^\//, '');
  const hashIndex = clean.indexOf('#');
  const hash = hashIndex >= 0 ? clean.slice(hashIndex) : '';
  const base = hashIndex >= 0 ? clean.slice(0, hashIndex) : clean;
  const sep = base.includes('?') ? '&' : '?';
  const share = cfg.shareCode ? `${sep}sharecode=${encodeURIComponent(cfg.shareCode)}` : '';
  return `${cfg.nodeOrigin}/${base}${share}${hash}`;
};
