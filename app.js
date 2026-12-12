(function (global) {
  'use strict';

  const normalize = value => value.normalize('NFC').trim().toLocaleLowerCase('id-ID');
  const DIGRAPHS = [['ny', 'n'], ['ng', 'n'], ['kh', 'k'], ['sy', 's'], ['ts', 't']];
  const fold = text => DIGRAPHS.reduce((out, [from, to]) => out.split(from).join(to), text.normalize('NFC').toLocaleLowerCase('id-ID'));
  function matchQuery(all, query) {
    const exact = all.filter(entry => entry.key.startsWith(query));
    if (exact.length) return { list: exact, mode: 'prefix' };
    const folded = fold(query);
    if (folded !== query && [...folded].length >= 2) {
      const similar = all.filter(entry => fold(entry.key).startsWith(folded));
      if (similar.length) return { list: similar, mode: 'similar' };
    }
    const contains = all.filter(entry => entry.key.includes(query));
    return { list: contains, mode: contains.length ? 'contains' : 'empty' };
  }
  const collator = new Intl.Collator('id', { sensitivity: 'variant' });
  // Dataset entries may carry a hyphen (reduplicated forms like rumah-rumahan),
  // so the query allows an inner hyphen but no other punctuation.
  const latin = /^[\p{Script=Latin}\p{M}]+(?:-[\p{Script=Latin}\p{M}]+)*$/u;
  const USED_KEY = 'kata-used-v1';
  const USED_SCHEMA = 1;

  function prepareDataset(data) {
    if (data?.schemaVersion !== 1 || typeof data.version !== 'string' || !Array.isArray(data.words) || !data.words.length) {
      throw new Error('Dataset schema is invalid');
    }
    if (!['demo', 'curated'].includes(data.kind)) throw new Error('Dataset kind is invalid');
    const entries = new Map();
    for (const item of data.words) {
      if (typeof item?.word !== 'string' || !item.word.trim() || !Array.isArray(item.sources) || !item.sources.length) {
        throw new Error('Dataset entry is invalid');
      }
      if (data.kind === 'curated' && item.status !== 'approved') throw new Error('Unreviewed entry');
      const key = normalize(item.word);
      if (entries.has(key)) throw new Error('Duplicate entry');
      entries.set(key, { word: item.word.normalize('NFC'), key });
    }
    return [...entries.values()].sort((a, b) => collator.compare(a.word, b.word) || (a.word < b.word ? -1 : a.word > b.word ? 1 : 0));
  }

  function mount(root, options = {}) {
    const doc = root.ownerDocument;
    const win = doc.defaultView;
    const find = name => root.querySelector(`[data-ref="${name}"]`);
    const action = name => root.querySelector(`[data-action="${name}"]`);
    const input = root.querySelector('input');
    const form = root.querySelector('form');
    const list = find('list');
    const content = find('content');
    const clear = action('clear');
    const more = action('more');
    const retry = action('retry');
    const error = root.querySelector('#input-error');
    const systemTheme = win.matchMedia('(prefers-color-scheme: dark)');
    const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = win.matchMedia('(hover: hover) and (pointer: fine)');
    const events = new win.AbortController();
    let entries = [], matches = [], shown = 20, dataKind = 'demo';
    let used = new Set(), hideUsed = true, matchMode = 'prefix';
    const wordByKey = new Map();
    let ready = false, failed = false, composing = false, destroyed = false;
    let loadId = 0, announcementTimer, requestController;
    let status = 'initial', manualTheme = null, lenis = null;
    let gsap = null, motion = null, Lenis = null;
    let gsapScope = null;
    const buttonAnimations = new Map();
    const on = (node, type, listener, extra = {}) => node.addEventListener(type, listener, { ...extra, signal: events.signal });
    const hideUsedInput = find('hide-used');

    try { manualTheme = win.localStorage.getItem('kata-theme'); } catch {}
    if (!['light', 'dark'].includes(manualTheme)) manualTheme = null;

    function loadUsed() {
      try {
        const raw = win.localStorage.getItem(USED_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.schema !== USED_SCHEMA || !Array.isArray(parsed.words)) return;
        used = new Set(parsed.words.filter(item => typeof item === 'string' && item).map(normalize));
      } catch { used = new Set(); }
    }

    function saveUsed() {
      try { win.localStorage.setItem(USED_KEY, JSON.stringify({ schema: USED_SCHEMA, words: [...used].sort() })); } catch {}
    }

    function visibleMatches() {
      return hideUsed ? matches.filter(entry => !used.has(entry.key)) : matches;
    }

    function syncTools() {
      const hasMarks = used.size > 0;
      find('tools').hidden = !hasMarks;
      action('nav-reset').hidden = !hasMarks;
      find('used-count').textContent = hasMarks ? `${used.size.toLocaleString('id-ID')} kata terpakai` : '';
      hideUsedInput.checked = hideUsed;
    }

    loadUsed();

    function applyTheme() {
      const theme = manualTheme || (systemTheme.matches ? 'dark' : 'light');
      root.dataset.theme = theme;
      const next = theme === 'light' ? 'gelap' : 'terang';
      action('theme').setAttribute('aria-label', `Gunakan tema ${next}`);
      find('theme-label').textContent = `Tema ${next}`;
      if (root.hasAttribute('data-standalone')) {
        doc.documentElement.style.colorScheme = theme;
        doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f6f8f5' : '#111a15');
      }
    }

    function announce(text, immediate = false) {
      win.clearTimeout(announcementTimer);
      announcementTimer = win.setTimeout(() => {
        if (!destroyed) find('announcement').textContent = text;
      }, immediate ? 0 : 300);
    }

    function clearResultMotion() {
      if (!gsap) return;
      gsapScope?.revert();
      gsapScope = null;
      gsap.killTweensOf([content, ...list.children]);
      gsap.set([content, ...list.children], { clearProps: 'transform' });
    }

    function animateResults(nodes, amount, duration) {
      if (!gsap || reduced.matches || !nodes.length) return;
      try {
        gsapScope = gsap.context(() => {
          gsap.fromTo(nodes, { y: amount }, { y: 0, duration, ease: 'power2.out', clearProps: 'transform', overwrite: true });
        }, root);
      } catch { clearResultMotion(); }
    }

    function showState(next, title, detail = '') {
      status = next;
      root.dataset.status = next;
      list.hidden = true;
      list.replaceChildren();
      find('state').hidden = false;
      find('state-title').textContent = title;
      find('state-detail').textContent = detail;
      find('state-detail').hidden = !detail;
      find('state-actions').hidden = next !== 'all-used';
      find('skeleton').hidden = next !== 'loading';
      retry.hidden = next !== 'error';
      retry.disabled = false;
      find('more-group').hidden = true;
      find('count').textContent = '';
      find('title').textContent = 'Hasil pencarian';
      content.setAttribute('aria-busy', String(next === 'loading'));
    }

    function rowButton(entry) {
      const isUsed = used.has(entry.key);
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'mark-button';
      button.dataset.word = entry.key;
      button.textContent = isUsed ? 'Batalkan tanda' : 'Tandai terpakai';
      button.setAttribute('aria-label', isUsed ? `Batalkan tanda ${entry.word}` : `Tandai ${entry.word} sebagai terpakai`);
      return button;
    }

    function buildRow(entry, prefixLength) {
      const row = doc.createElement('li');
      row.dataset.word = entry.key;
      if (used.has(entry.key)) row.classList.add('is-used');
      const text = doc.createElement('span');
      text.className = 'word-text';
      const strong = doc.createElement('strong');
      const letters = [...entry.word];
      strong.textContent = letters.slice(0, prefixLength).join('');
      text.append(strong, doc.createTextNode(letters.slice(prefixLength).join('')));
      if (used.has(entry.key)) {
        const tag = doc.createElement('span');
        tag.className = 'used-tag';
        tag.textContent = 'terpakai';
        text.append(' ', tag);
      }
      row.append(text, rowButton(entry));
      return row;
    }

    function paint(animate = false) {
      const previous = status;
      const visible = visibleMatches();
      const query = normalize(input.value);
      const prefixLength = [...query].length;
      list.replaceChildren(...visible.slice(0, shown).map(entry => buildRow(entry, entry.key.startsWith(query) ? prefixLength : 0)));
      list.hidden = false;
      find('state').hidden = true;
      find('skeleton').hidden = true;
      retry.hidden = true;
      content.setAttribute('aria-busy', 'false');
      find('title').replaceChildren(doc.createTextNode(matchMode === 'contains' ? 'Kata yang memuat ' : matchMode === 'similar' ? 'Kata mirip awalan ' : 'Kata berawalan '));
      const prefix = doc.createElement('span');
      prefix.className = 'prefix';
      prefix.textContent = `“${query}”`;
      find('title').append(prefix);
      const suffix = dataKind === 'demo' ? ' kata contoh' : ' kata';
      find('count').textContent = visible.length.toLocaleString('id-ID') + (hideUsed ? ' tersedia' : suffix);
      find('shown').textContent = `Menampilkan ${Math.min(shown, visible.length)} dari ${visible.length} kata.`;
      find('more-group').hidden = visible.length <= 20;
      more.hidden = shown >= visible.length;
      status = 'results';
      root.dataset.status = status;
      if (animate || previous !== 'results') animateResults([content], 2, 0.16);
      lenis?.resize();
    }

    function appendMore() {
      const visible = visibleMatches();
      const start = list.children.length;
      const prefixLength = [...normalize(input.value)].length;
      list.append(...visible.slice(start, shown).map(entry => buildRow(entry, prefixLength)));
      find('shown').textContent = `Menampilkan ${Math.min(shown, visible.length)} dari ${visible.length} kata.`;
      more.hidden = shown >= visible.length;
      find('more-group').hidden = visible.length <= 20;
      animateResults([...list.children].slice(start, start + 6), 4, 0.18);
      if (more.hidden && doc.activeElement === more && list.children[start]) {
        const next = list.children[start].querySelector('button');
        next.focus({ preventScroll: true });
      }
      announce(find('shown').textContent, true);
      lenis?.resize();
    }

    function render() {
      clearResultMotion();
      clear.hidden = !input.value;
      shown = 20;
      const query = normalize(input.value);
      const invalid = [...query].length > 64 ? 'Gunakan paling banyak 64 karakter.'
        : query && !latin.test(query) ? 'Gunakan huruf saja, tanpa angka atau tanda baca.' : '';
      error.textContent = invalid;
      error.hidden = !invalid;
      input.setAttribute('aria-invalid', String(Boolean(invalid)));
      syncTools();
      if (invalid) {
        showState('invalid', 'Periksa huruf awal yang dimasukkan.');
        announce(invalid);
      } else if (failed) {
        showState('error', 'Daftar kata gagal dimuat.', 'Periksa koneksi lalu coba lagi.');
        announce('Daftar kata gagal dimuat. Coba lagi.', true);
      } else if (!ready) {
        showState('loading', 'Memuat daftar kata…');
        announce('Memuat daftar kata.');
      } else if (!query) {
        showState('initial', 'Ketik satu huruf untuk melihat kata yang cocok.');
        announce('Pencarian dikosongkan.');
      } else {
        const result = matchQuery(entries, query);
        matches = result.list;
        matchMode = result.mode;
        if (!matches.length) {
          showState('empty', `Belum ada kata berawalan “${query}” di daftar.`, 'Coba kurangi huruf atau periksa ejaan.');
          announce(`Tidak ada hasil berawalan ${query}.`);
        } else if (hideUsed && !visibleMatches().length) {
          showState('all-used', `Semua kandidat berawalan “${query}” sudah ditandai terpakai.`, 'Tampilkan kata terpakai atau reset tanda untuk melihat kandidat lagi.');
          find('count').textContent = `0 dari ${matches.length.toLocaleString('id-ID')} tersedia`;
          announce(`Semua ${matches.length} kandidat berawalan ${query} sudah terpakai.`, true);
        } else {
          paint();
          if (status === 'results') announce(`${find('count').textContent} ${matchMode === 'contains' ? 'memuat' : matchMode === 'similar' ? 'mirip awalan' : 'berawalan'} ${query}.`);
        }
      }
      lenis?.resize();
    }

    async function reload() {
      const id = ++loadId;
      requestController?.abort();
      requestController = new win.AbortController();
      ready = false;
      failed = false;
      render();
      try {
        const data = await options.loadData({ signal: requestController.signal });
        const prepared = prepareDataset(data);
        if (destroyed || id !== loadId) return;
        entries = prepared;
        wordByKey.clear();
        for (const entry of entries) wordByKey.set(entry.key, entry);
        dataKind = data.kind;
        find('demo-note').hidden = data.kind !== 'demo';
        find('data-kind').textContent = data.kind === 'demo' ? 'Contoh demonstrasi' : 'Dataset terkurasi';
        find('data-version').textContent = data.version;
        find('data-description').textContent = data.description || 'Daftar kata berdasarkan sumber yang tercantum pada atribusi.';
        ready = true;
        render();
      } catch (error) {
        if (destroyed || id !== loadId || error.name === 'AbortError') return;
        failed = true;
        render();
      }
    }

    function syncScroll() {
      const allowed = !destroyed && !reduced.matches && finePointer.matches && Lenis && options.smoothScroll !== false;
      if (!allowed) { lenis?.destroy(); lenis = null; return; }
      if (!lenis) {
        try {
          lenis = new Lenis({ autoRaf: true, anchors: false, lerp: 0.18, syncTouch: false });
        } catch { lenis = null; }
      }
    }

    function syncReducedMotion() {
      if (reduced.matches) {
        clearResultMotion();
        for (const [button, animation] of buttonAnimations) {
          animation.stop();
          button.style.removeProperty('transform');
        }
        buttonAnimations.clear();
      }
      syncScroll();
    }

    function pressFeedback(button, pressed) {
      if (!motion || reduced.matches || button.disabled) return;
      buttonAnimations.get(button)?.stop();
      try {
        const animation = motion.animate(button, { scale: pressed ? 0.98 : 1 }, { duration: 0.1, ease: 'easeOut' });
        buttonAnimations.set(button, animation);
      } catch { button.style.removeProperty('transform'); }
    }

    applyTheme();
    on(systemTheme, 'change', () => { if (!manualTheme) applyTheme(); });
    on(reduced, 'change', syncReducedMotion);
    on(finePointer, 'change', syncScroll);
    on(form, 'submit', event => event.preventDefault());
    on(input, 'compositionstart', () => { composing = true; });
    on(input, 'compositionend', () => { composing = false; render(); });
    on(input, 'input', event => { if (!composing && !event.isComposing) render(); });
    on(clear, 'click', () => { input.value = ''; render(); input.focus({ preventScroll: true }); });
    on(retry, 'click', () => { input.focus({ preventScroll: true }); reload(); });
    on(more, 'click', () => { clearResultMotion(); shown += 20; appendMore(); });

    function markUsed(key, isUsed) {
      const word = wordByKey.get(key)?.word || key;
      if (isUsed) used.add(key); else used.delete(key);
      saveUsed();
      clearResultMotion();
      render();
      syncTools();
      if (status === 'results') animateResults([content], 2, 0.16);
      announce(isUsed ? `${word} ditandai terpakai.` : `${word} kembali tersedia.`, true);
    }

    function resetMarks() {
      if (!used.size) return;
      const total = used.size;
      used = new Set();
      saveUsed();
      clearResultMotion();
      render();
      syncTools();
      announce(`${total} tanda dihapus. Semua kata tersedia lagi.`, true);
    }

    on(list, 'click', event => {
      const button = event.target.closest('.mark-button');
      if (!button) return;
      const row = button.closest('li');
      const wasUsed = used.has(button.dataset.word);
      const rows = [...list.children];
      const index = rows.indexOf(row);
      markUsed(button.dataset.word, !wasUsed);
      const remaining = [...list.children];
      const target = remaining[Math.min(index, remaining.length - 1)]?.querySelector('.mark-button');
      (target || input).focus({ preventScroll: true });
    });
    for (const [type, pressed] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false], ['pointerleave', false], ['keyup', false]]) {
      on(list, type, event => {
        const button = event.target.closest('.mark-button');
        if (button && (type !== 'keyup' || ['Enter', ' '].includes(event.key))) pressFeedback(button, pressed);
      });
    }
    on(list, 'keydown', event => {
      const button = event.target.closest('.mark-button');
      if (button && ['Enter', ' '].includes(event.key)) pressFeedback(button, true);
    });
    on(list, 'focusout', event => {
      const button = event.target.closest('.mark-button');
      if (button) pressFeedback(button, false);
    });
    on(hideUsedInput, 'change', () => {
      hideUsed = hideUsedInput.checked;
      clearResultMotion();
      render();
      announce(hideUsed ? 'Kata terpakai disembunyikan.' : 'Kata terpakai ditampilkan.', true);
    });
    for (const name of ['reset-marks', 'state-reset', 'nav-reset']) on(action(name), 'click', resetMarks);
    on(action('state-show-used'), 'click', () => {
      hideUsed = false;
      syncTools();
      render();
      announce('Kata terpakai ditampilkan.', true);
    });
    on(action('theme'), 'click', () => {
      manualTheme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { win.localStorage.setItem('kata-theme', manualTheme); } catch {}
      applyTheme();
    });
    for (const button of root.querySelectorAll('[data-action]')) {
      on(button, 'pointerdown', () => pressFeedback(button, true));
      on(button, 'pointerup', () => pressFeedback(button, false));
      on(button, 'pointercancel', () => pressFeedback(button, false));
      on(button, 'pointerleave', () => pressFeedback(button, false));
      on(button, 'keydown', event => { if (['Enter', ' '].includes(event.key)) pressFeedback(button, true); });
      on(button, 'keyup', event => { if (['Enter', ' '].includes(event.key)) pressFeedback(button, false); });
      on(button, 'blur', () => pressFeedback(button, false));
    }
    for (const link of root.querySelectorAll('a[href^="#"]')) {
      on(link, 'click', event => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button > 0) return;
        const target = root.querySelector(link.getAttribute('href'));
        if (!target) return;
        if (options.navigate) {
          event.preventDefault();
          options.navigate(target);
          return;
        }
        if (!lenis) {
          if (target.id === 'pencarian') win.setTimeout(() => input.focus({ preventScroll: true }), 0);
          return;
        }
        event.preventDefault();
        try { win.history.pushState(null, '', link.getAttribute('href')); } catch {}
        lenis.scrollTo(target, { duration: 0.4, onComplete: () => {
          if (target.id === 'pencarian') input.focus({ preventScroll: true });
        } });
      });
    }

    const loading = reload();
    const libraries = Promise.allSettled(['gsap', 'motion', 'lenis'].map(async name => {
      if (!options.loadLibrary) return;
      const library = await options.loadLibrary(name);
      if (destroyed) return;
      if (name === 'gsap') gsap = library;
      if (name === 'motion') motion = library;
      if (name === 'lenis') { Lenis = library; syncScroll(); }
    }));

    function destroy() {
      destroyed = true;
      loadId++;
      events.abort();
      requestController?.abort();
      win.clearTimeout(announcementTimer);
      clearResultMotion();
      for (const [button, animation] of buttonAnimations) { animation.stop(); button.style.removeProperty('transform'); }
      lenis?.destroy();
    }

    return { ready: loading, libraries, reload, destroy, getStatus: () => status };
  }

  function scriptLoader(sources, win = global) {
    const names = { gsap: 'gsap', motion: 'Motion', lenis: 'Lenis' };
    const promises = new Map();
    return name => {
      if (!promises.has(name)) promises.set(name, new Promise((resolve, reject) => {
        if (win[names[name]]) { resolve(win[names[name]]); return; }
        const script = win.document.createElement('script');
        script.src = sources[name];
        script.async = true;
        script.onload = () => win[names[name]] ? resolve(win[names[name]]) : reject(new Error(`Missing ${name} export`));
        script.onerror = () => reject(new Error(`Could not load ${name}`));
        win.document.head.append(script);
      }));
      return promises.get(name);
    };
  }

  global.KataApp = { mount, normalize, prepareDataset, scriptLoader };
  const standalone = global.document?.querySelector('#kata-app[data-standalone]');
  if (standalone) {
    const loadData = async ({ signal }) => {
      const response = await fetch(new URL('data/words.json', global.document.baseURI), { signal, cache: 'no-cache' });
      if (!response.ok) throw new Error('Could not load dataset');
      return response.json();
    };
    global.kataApplication = mount(standalone, {
      loadData,
      loadLibrary: scriptLoader({ gsap: 'vendor/gsap/gsap.min.js', motion: 'vendor/motion/motion.js', lenis: 'vendor/lenis/lenis.min.js' })
    });
    global.addEventListener('pagehide', event => { if (!event.persisted) global.kataApplication.destroy(); });
  }
})(window);
