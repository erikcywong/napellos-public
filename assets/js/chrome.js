(() => {
  const page = document.body.dataset.page || '';
  const active = key => page === key ? ' class="on" aria-current="page"' : '';
  const header = document.querySelector('#site-header');
  if (header) {
    header.innerHTML = `
      <div class="topbar"><nav class="nav" aria-label="Main navigation">
        <a class="brand" href="index.html" aria-label="NapellOS home">
          <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
          <span>NapellOS<small>COFFEE, VERIFIED BY DESIGN</small></span>
        </a>
        <div class="nav-links" id="nav-links">
          <a href="index.html" data-nav="overview"${active('home') || active('public-home')}>Overview</a>
          <a href="businesses.html" data-gated="businesses.html"${active('businesses')}>Businesses</a>
          <a href="platform.html" data-gated="platform.html"${active('platform')}>Platform</a>
          <div class="nav-drop">
            <button type="button" aria-haspopup="true">Evidence & model ↓</button>
            <div class="drop-menu">
              <a href="evidence.html" data-gated="evidence.html">Carbon evidence<span>Recomputable records, not offsets</span></a>
              <a href="model.html" data-gated="model.html">Business model<span>Revenue engines and scenarios</span></a>
              <a href="data-room.html" data-gated="data-room.html">Data room · NDA<span>Confidential diligence tier</span></a>
            </div>
          </div>
          <a href="invest.html"${active('invest')}>Invest</a>
        </div>
        <div class="lang-switch" role="group" aria-label="Language">
          <button type="button" class="lang-btn" data-lang="en" aria-pressed="true">EN</button>
          <button type="button" class="lang-btn" data-lang="zh" aria-pressed="false">中文</button>
          <button type="button" class="lang-btn" data-lang="ar" lang="ar" aria-pressed="false">العربية</button>
        </div>
        <a class="nav-cta" href="invest.html#contact" data-nav-cta>Investor access ↗</a>
        <button class="menu-toggle" aria-expanded="false" aria-controls="nav-links">Menu</button>
      </nav></div>`;
    const toggle = header.querySelector('.menu-toggle');
    const links = header.querySelector('.nav-links');
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }
  const footer = document.querySelector('#site-footer');
  if (footer) {
    footer.innerHTML = `<footer><div class="shell footer-grid">
      <div><strong style="color:var(--text)">NapellOS</strong><br>Coffee production, data and evidence infrastructure.<br><span class="mono">Private investor platform · Members only</span></div>
      <div class="footer-links"><a href="invest.html">Investor access</a><a href="invest.html#contact">Request access</a><a href="https://carbonverify.cn" rel="noopener">carbonverify.cn ↗</a></div>
    </div><div class="shell" style="margin-top:24px">Illustrative venture design. Not an offer of securities, investment advice, a financial forecast, regulatory approval or a claim of commercial adoption.</div></footer>`;
  }

  function applySessionState(backend, user) {
    const isNode = backend.isNode;
    const overviewLink = header?.querySelector('[data-nav="overview"]');
    const brand = header?.querySelector('.brand');
    const cta = header?.querySelector('[data-nav-cta]');
    document.querySelectorAll('[data-gated]').forEach(link => {
      const target = link.dataset.gated;
      if (user || isNode) {
        link.href = target;
        link.target = '';
      } else if (window.NAPELL_GATED_HREF) {
        link.href = window.NAPELL_GATED_HREF(target);
      } else {
        link.href = target;
      }
    });
    if (user) {
      if (brand) brand.href = 'overview.html';
      if (overviewLink) {
        overviewLink.href = 'overview.html';
        if (page === 'home') { overviewLink.classList.add('on'); overviewLink.setAttribute('aria-current', 'page'); }
      }
      if (cta) cta.href = 'invest.html#session';
      document.dispatchEvent(new CustomEvent('napell:auth', { detail: { user } }));
    }
  }

  if (window.NAPELL_BACKEND) {
    window.NAPELL_BACKEND.then(async backend => {
      let user = null;
      if (backend.isNode) {
        try {
          const res = await fetch('/api/me', { headers: { Accept: 'application/json' }, cache: 'no-store' });
          if (res.ok) user = (await res.json()).user;
        } catch (_) {}
      }
      applySessionState(backend, user);
    });
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add('visible'); });
  }, { threshold: .08 });
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  window.NapellI18n?.apply();
})();
