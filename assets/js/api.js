window.NapellAPI = (() => {
  let cache;
  async function loadPlatform() {
    if (cache) return cache;
    const sources = ['/api/platform', 'assets/data/platform.json'];
    let lastError;
    for (const source of sources) {
      try {
        const response = await fetch(source, { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error(`Data source returned ${response.status}`);
        const data = await response.json();
        if (!data.businesses || !data.revenueStreams) throw new Error('Invalid platform payload');
        cache = { data, source: source.startsWith('/api/') ? 'Live Node API' : 'Static data replica' };
        return cache;
      } catch (error) { lastError = error; }
    }
    throw lastError;
  }
  return { loadPlatform };
})();
