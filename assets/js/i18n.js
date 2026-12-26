window.NapellI18n = (() => {
  const STORAGE_KEY = 'napellos_lang';
  const LANGUAGES = {
    en: { html: 'en', dir: 'ltr', label: 'English' },
    zh: { html: 'zh-CN', dir: 'ltr', label: '普通话（简体中文）' },
    ar: { html: 'ar-SA', dir: 'rtl', label: 'العربية (السعودية)' }
  };
  const tables = { zh: new Map(), ar: new Map() };
  (window.NAPELLOS_TRANSLATIONS || []).forEach(([key, zh, ar]) => {
    tables.zh.set(key, zh);
    tables.ar.set(key, ar);
  });

  let language = 'en';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (Object.prototype.hasOwnProperty.call(LANGUAGES, saved)) language = saved;
  } catch (_) {}

  const originalText = new WeakMap();
  const originalAttrs = new WeakMap();
  let originalTitle = document.title;
  const description = document.querySelector('meta[name="description"]');
  const originalDescription = description ? description.getAttribute('content') : '';

  function t(key) {
    const text = String(key ?? '');
    if (language === 'en') return text;
    return tables[language]?.get(text) ?? text;
  }

  function format(key, variables = {}) {
    return t(key).replace(/\{(\w+)\}/g, (_, name) => variables[name] ?? '');
  }

  function setDocumentLocale() {
    const meta = LANGUAGES[language];
    document.documentElement.lang = meta.html;
    document.documentElement.dir = meta.dir;
    document.documentElement.dataset.language = language;
  }

  function translateNode(node) {
    if (!originalText.has(node)) originalText.set(node, node.nodeValue || '');
    const raw = originalText.get(node);
    const trimmed = raw.trim();
    if (!trimmed) return;
    const translated = t(trimmed);
    const leading = raw.match(/^\s*/)?.[0] || '';
    const trailing = raw.match(/\s*$/)?.[0] || '';
    const next = `${leading}${translated}${trailing}`;
    if (node.nodeValue !== next) node.nodeValue = next;
  }

  function apply(root = document) {
    setDocumentLocale();

    if (!originalTitle) originalTitle = document.title;
    document.title = t(originalTitle);
    if (description) description.setAttribute('content', t(originalDescription));

    const scope = root === document ? document : root;
    const walker = document.createTreeWalker(scope === document ? document.body : scope, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || parent.closest('script, style, pre, code, [data-i18n-skip]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(translateNode);

    const elements = root === document
      ? document.querySelectorAll('[placeholder], [title], [aria-label]')
      : root.querySelectorAll('[placeholder], [title], [aria-label]');
    elements.forEach(element => {
      if (!originalAttrs.has(element)) originalAttrs.set(element, {});
      const originals = originalAttrs.get(element);
      ['placeholder', 'title', 'aria-label'].forEach(attr => {
        if (!element.hasAttribute(attr)) return;
        if (!(attr in originals)) originals[attr] = element.getAttribute(attr);
        element.setAttribute(attr, t(originals[attr]));
      });
    });

    document.querySelectorAll('.lang-btn[data-lang]').forEach(button => {
      const selected = button.dataset.lang === language;
      button.classList.toggle('on', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function setLanguage(next) {
    if (!Object.prototype.hasOwnProperty.call(LANGUAGES, next)) return;
    language = next;
    try { localStorage.setItem(STORAGE_KEY, language); } catch (_) {}
    apply();
    document.dispatchEvent(new CustomEvent('napell:language', { detail: { language } }));
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('.lang-btn[data-lang]');
    if (button) setLanguage(button.dataset.lang);
  });

  setDocumentLocale();
  apply();
  return { t, format, apply, setLanguage, get language() { return language; }, LANGUAGES };
})();
