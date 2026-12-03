/* MOULT — site script. Vanilla JS, no build step, works from disk. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = $('#page');
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DICT = window.I18N || { en: {} };
  const LANGS = ['en', 'de', 'uk'];
  const LABEL = { en: 'EN', de: 'DE', uk: 'UA' };
  const LOCALE = { en: 'en-GB', de: 'de-AT', uk: 'uk-UA' };

  /* ================= Language ================= */
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const pickLang = () => {
    const q = new URLSearchParams(location.search).get('lang');
    const fromQ = q && (q.toLowerCase() === 'ua' ? 'uk' : q.toLowerCase());
    if (LANGS.includes(fromQ)) return fromQ;
    const saved = store.get('moult-lang');
    if (LANGS.includes(saved)) return saved;
    const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
    return nav === 'de' ? 'de' : (nav === 'uk' ? 'uk' : 'en');
  };
  let lang = pickLang();
  const t = key => {
    const v = (DICT[lang] || {})[key];
    return v !== undefined ? v : DICT.en[key];
  };
  const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ================= Headline lines ================= */
  const splits = $$('.split');
  // remember each source line's style class once, from the original markup
  splits.forEach(el => {
    el._src = $$('.ln-in', el).map(n => ({ cls: n.className.replace('ln-in', '').trim(), text: n.textContent.trim() }));
  });
  function buildSplit(el) {
    const key = el.dataset.i18nLines;
    const texts = key ? t(key) : el._src.map(s => s.text);
    const lines = texts.map((text, i) => ({ text, cls: (el._src[i] || el._src[el._src.length - 1]).cls }));
    // one span per word, then group words by rendered row (and by source line)
    el.innerHTML = '';
    const words = [];
    lines.forEach((l, li) => l.text.split(/\s+/).forEach(w => {
      const s = document.createElement('span');
      s.textContent = w; s.className = l.cls; s.dataset.p = li; s.style.display = 'inline-block';
      words.push(s); el.append(s, ' ');
    }));
    const rows = [];
    words.forEach(w => {
      const top = Math.round(w.offsetTop), last = rows[rows.length - 1];
      if (last && last.top === top && last.p === w.dataset.p) last.w.push(w);
      else rows.push({ top, p: w.dataset.p, w: [w] });
    });
    el.innerHTML = '';
    rows.forEach((r, i) => {
      const ln = document.createElement('span'); ln.className = 'ln';
      const inn = document.createElement('span'); inn.className = ('ln-in ' + (r.w[0].className || '')).trim();
      inn.style.setProperty('--l', i);
      inn.textContent = r.w.map(w => w.textContent).join(' ');
      ln.append(inn); el.append(ln);
    });
  }
  const resplit = () => splits.forEach(buildSplit);

  /* ================= Apply language ================= */
  function applyLang(next, opts = {}) {
    lang = LANGS.includes(next) ? next : 'en';
    root.lang = lang;
    document.title = t('meta.title');
    const md = $('meta[name="description"]'); if (md) md.content = t('meta.desc');

    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    $$('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    $$('[data-i18n-list]').forEach(el => { el.innerHTML = t(el.dataset.i18nList).map(x => `<li>${esc(x)}</li>`).join(''); });

    $$('[data-lang]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.lang === lang)));
    $('[data-lang-label]').textContent = LABEL[lang];
    mb.textContent = sheet.classList.contains('is-open') ? t('nav.close') : t('nav.menu');

    resplit();
    renderCase(false);
    setPos(pos);
    renderBrief();
    renderJournal();
    if (dlgState) openDialog(dlgState, true);
    if (!opts.silent) store.set('moult-lang', lang);
  }

  /* ================= Elements used across features ================= */
  const nav = $('#nav'), hero = $('#hero');
  const sheet = $('#sheet'), mb = $('#menu-btn');
  const ba = $('#ba'), knob = $('.ba-knob', ba);
  let pos = 50;

  /* ================= Ready ================= */
  let isReady = false;
  const ready = () => {
    if (isReady) return; isReady = true;
    resplit(); // fonts are in: measure lines with the real font
    // setTimeout, not rAF: background tabs still render
    setTimeout(() => { page.classList.add('is-ready'); $('#hero-title').classList.add('in'); }, 30);
    openFromHash();
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(ready);
  setTimeout(ready, 1500);
  let rw = innerWidth;
  addEventListener('resize', () => { if (Math.abs(innerWidth - rw) > 40) { rw = innerWidth; resplit(); } });

  /* ================= Reveal on scroll ================= */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  const pending = $$('.rv, .split:not(#hero-title)').filter(el => !el.closest('.rail'));
  pending.forEach(el => io.observe(el));
  const rail = $('#rail');
  const railIo = new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    $$('.rv', e.target).forEach(c => c.classList.add('in')); o.disconnect();
  }, { threshold: 0.15 });
  railIo.observe(rail);
  // safety net: anything already passed after a fast scroll or a jump is shown
  let sweepT = 0;
  const sweep = () => {
    const lim = innerHeight * 0.95;
    pending.forEach(el => {
      if (!el.classList.contains('in') && el.getBoundingClientRect().top < lim) { el.classList.add('in'); io.unobserve(el); }
    });
    if (rail.getBoundingClientRect().top < lim) $$('.rv', rail).forEach(c => c.classList.add('in'));
  };
  addEventListener('scroll', () => { clearTimeout(sweepT); sweepT = setTimeout(sweep, 140); }, { passive: true });
  addEventListener('hashchange', () => setTimeout(sweep, 400));
  addEventListener('load', () => setTimeout(sweep, 200));

  /* ================= Menu ================= */
  new IntersectionObserver(([e]) => nav.classList.toggle('is-solid', !e.isIntersecting),
    { rootMargin: '-88px 0px 0px 0px', threshold: 0 }).observe($('.hero-body', hero));

  const links = $$('.nav-links a');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['work', 'services', 'process', 'studio', 'journal'].forEach(id => { const el = document.getElementById(id); if (el) spy.observe(el); });

  $('#scroll-btn').addEventListener('click', () => $('#facts').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }));

  /* language dropdown */
  const langBox = $('#lang'), langBtn = $('.lang-btn', langBox);
  const closeLang = () => { langBox.classList.remove('is-open'); langBtn.setAttribute('aria-expanded', 'false'); };
  langBtn.addEventListener('click', e => {
    e.stopPropagation();
    const open = !langBox.classList.contains('is-open');
    langBox.classList.toggle('is-open', open); langBtn.setAttribute('aria-expanded', String(open));
    if (open) $('[aria-checked="true"]', langBox).focus();
  });
  $$('[data-lang]').forEach(b => b.addEventListener('click', () => {
    const wasDropdown = langBox.contains(b);
    applyLang(b.dataset.lang);
    if (wasDropdown) { closeLang(); langBtn.focus(); }
  }));
  document.addEventListener('click', e => { if (!langBox.contains(e.target)) closeLang(); });
  langBox.addEventListener('keydown', e => {
    const items = $$('.lang-list button', langBox), i = items.indexOf(document.activeElement);
    if (e.key === 'Escape') { closeLang(); langBtn.focus(); }
    if (e.key === 'ArrowDown' && i > -1) { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === 'ArrowUp' && i > -1) { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });

  /* mobile sheet */
  const setSheet = open => {
    sheet.classList.toggle('is-open', open); sheet.setAttribute('aria-hidden', String(!open));
    nav.classList.toggle('is-sheet', open);
    mb.setAttribute('aria-expanded', String(open)); mb.textContent = open ? t('nav.close') : t('nav.menu');
    root.classList.toggle('is-locked', open);
  };
  mb.addEventListener('click', () => setSheet(!sheet.classList.contains('is-open')));
  $$('a', sheet).forEach(a => a.addEventListener('click', () => setSheet(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('is-open')) { setSheet(false); mb.focus(); } });
  matchMedia('(min-width: 901px)').addEventListener('change', e => e.matches && setSheet(false));

  /* ================= Hero video ================= */
  const v = $('#hero-video');
  const saveData = navigator.connection && navigator.connection.saveData;
  if (!reduce && !saveData) {
    addEventListener('load', () => {
      v.src = matchMedia('(max-width: 760px)').matches ? v.dataset.srcSm : v.dataset.srcLg;
      v.addEventListener('playing', () => v.classList.add('is-on'), { once: true });
      new IntersectionObserver(([e]) => { e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }).observe(hero);
    });
  }

  /* ================= Before / After ================= */
  let dragging = false;
  function setPos(p) {
    pos = Math.max(0, Math.min(100, p));
    ba.style.setProperty('--pos', pos + '%');
    const n = Math.round(100 - pos);
    knob.setAttribute('aria-valuenow', n);
    knob.setAttribute('aria-valuetext', fmt(t('tf.value'), { n }));
  }
  const fromEvent = e => { const r = ba.getBoundingClientRect(); setPos((e.clientX - r.left) / r.width * 100); };
  ba.addEventListener('pointerdown', e => {
    dragging = true; ba.classList.add('is-drag', 'was-used'); ba.setPointerCapture(e.pointerId);
    stopHint(); fromEvent(e);
  });
  ba.addEventListener('pointermove', e => dragging && fromEvent(e));
  const endDrag = () => { dragging = false; ba.classList.remove('is-drag'); };
  ba.addEventListener('pointerup', endDrag); ba.addEventListener('pointercancel', endDrag);
  knob.addEventListener('keydown', e => {
    const step = e.shiftKey ? 10 : 4;
    if (e.key === 'ArrowLeft') setPos(pos - step);
    else if (e.key === 'ArrowRight') setPos(pos + step);
    else if (e.key === 'Home') setPos(0);
    else if (e.key === 'End') setPos(100);
    else return;
    e.preventDefault(); ba.classList.add('was-used'); stopHint();
  });
  let hintRaf = 0;
  const stopHint = () => cancelAnimationFrame(hintRaf);
  const hint = () => {
    if (reduce || ba.classList.contains('was-used')) return;
    const t0 = performance.now(), D = 2200;
    const tick = now => {
      const k = Math.min(1, (now - t0) / D);
      setPos(50 - Math.sin(k * Math.PI * 2) * 14 * (1 - k * .3));
      if (k < 1) hintRaf = requestAnimationFrame(tick); else setPos(50);
    };
    hintRaf = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { setTimeout(hint, 700); o.disconnect(); } }, { threshold: .6 }).observe(ba);

  const tabs = $$('.tab'), swaps = $$('.tf-swap');
  let cur = 0;
  function renderCase(animate) {
    const c = t('tf.cases')[cur], k = t('tf.k');
    const fill = () => swaps.forEach(s => {
      const f = s.dataset.f;
      if (f === 'num') s.textContent = String(cur + 1).padStart(2, '0');
      else if (f === 'list') s.innerHTML = c.list.map((x, i) => `<li><span>${esc(k[i])}</span>${esc(x)}</li>`).join('');
      else s.textContent = c[f];
      s.classList.remove('is-out');
    });
    if (!animate) return fill();
    swaps.forEach(s => s.classList.add('is-out'));
    setTimeout(fill, 220);
  }
  const showCase = i => {
    if (i === cur) return; cur = i;
    tabs.forEach((tb, k) => { tb.setAttribute('aria-selected', String(k === i)); tb.tabIndex = k === i ? 0 : -1; });
    $$('img', ba).forEach(img => img.classList.toggle('is-hidden', !img.dataset.k.endsWith(String(i))));
    renderCase(true);
  };
  tabs.forEach((tb, k) => {
    tb.addEventListener('click', () => showCase(k));
    tb.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = (k + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[n].focus(); showCase(n);
    });
  });
  $$('.wcard[data-case]').forEach(c => c.addEventListener('click', () => showCase(+c.dataset.case)));

  /* ================= Brief builder ================= */
  const groups = $$('.chips[data-group]');
  const visImgs = $$('.brief-vis img'), cap = $('#brief-cap'), out = $('#brief-text'), send = $('#brief-send');
  let visBtn = $('[data-group="scope"] [aria-pressed="true"]');
  const joinList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + t('brief.and') + ' ' + a[a.length - 1];
  const showVis = btn => {
    visBtn = btn;
    visImgs.forEach((im, k) => im.classList.toggle('is-on', k === +btn.dataset.img));
    cap.textContent = btn.textContent.trim();
  };
  function renderBrief() {
    const val = g => $$('[aria-pressed="true"]', $(`[data-group="${g}"]`)).map(b => b.dataset.v);
    const scopes = val('scope'), S = t('brief.scope');
    const scopeTxt = scopes.includes('everything') ? S.everything : joinList(scopes.map(x => S[x]));
    out.innerHTML = fmt(t('brief.sentence'), { scope: esc(scopeTxt), size: esc(val('size')[0]), when: esc(t('brief.when')[val('when')[0]]) });
    const body = out.textContent + '\n\n' + t('brief.tail');
    send.href = 'mailto:hello@moult.studio?subject=' + encodeURIComponent(t('brief.subject')) + '&body=' + encodeURIComponent(body);
    if (visBtn) cap.textContent = visBtn.textContent.trim();
  }
  groups.forEach(g => {
    const multi = g.hasAttribute('data-multi');
    $$('.chip', g).forEach(btn => btn.addEventListener('click', () => {
      if (multi) {
        const on = btn.getAttribute('aria-pressed') !== 'true';
        if (btn.dataset.v === 'everything' && on) $$('.chip', g).forEach(b => b.setAttribute('aria-pressed', 'false'));
        else if (on) $('[data-v="everything"]', g).setAttribute('aria-pressed', 'false');
        btn.setAttribute('aria-pressed', String(on));
        if (!$$('[aria-pressed="true"]', g).length) btn.setAttribute('aria-pressed', 'true'); // always keep one
        showVis(on ? btn : $$('[aria-pressed="true"]', g).pop());
      } else {
        $$('.chip', g).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      }
      renderBrief();
    }));
  });

  /* ================= Work rail ================= */
  const prev = $('.arw--prev'), next = $('.arw--next');
  const stepW = () => $('.wcard', rail).getBoundingClientRect().width + (parseFloat(getComputedStyle(rail).columnGap) || 12);
  const syncArrows = () => {
    prev.disabled = rail.scrollLeft < 4;
    next.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 4;
  };
  prev.addEventListener('click', () => rail.scrollBy({ left: -stepW(), behavior: reduce ? 'auto' : 'smooth' }));
  next.addEventListener('click', () => rail.scrollBy({ left: stepW(), behavior: reduce ? 'auto' : 'smooth' }));
  rail.addEventListener('scroll', syncArrows, { passive: true });
  addEventListener('resize', syncArrows); syncArrows();
  rail.addEventListener('keydown', e => {
    if (e.target !== rail) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
  });
  $$('.wcard[data-open]').forEach(c => c.addEventListener('click', e => {
    e.preventDefault();
    openDialog({ type: 'case', id: c.dataset.open, img: c.dataset.img });
  }));

  /* ================= Journal ================= */
  const jr = $('#jr');
  function renderJournal() {
    const df = new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short', year: 'numeric' });
    jr.innerHTML = t('jr.posts').map((p, i) => `
      <li><a href="#note-${i + 1}" data-note="${i}">
        <time datetime="${p.date}">${esc(df.format(new Date(p.date + 'T12:00:00')))}</time>
        <h3>${esc(p.title)}</h3>
        <span class="cat">${esc(p.cat)}</span>
        <svg class="ico"><use href="#i-ne"/></svg>
      </a></li>`).join('');
  }
  jr.classList.add('rv'); io.observe(jr); pending.push(jr);
  jr.addEventListener('click', e => {
    const a = e.target.closest('[data-note]'); if (!a) return;
    e.preventDefault(); openDialog({ type: 'note', i: +a.dataset.note });
  });

  /* ================= Dialog (cases, notes, legal) ================= */
  const dlg = $('#dlg'), dlgContent = $('#dlg-content');
  let dlgState = null;
  function dialogHTML(st) {
    if (st.type === 'case') {
      const c = t('work.cases')[st.id], k = t('tf.k');
      return `<p class="dlg-eyebrow">${esc(t('work.case'))}</p>
        <h3 id="dlg-title">${esc(c.name)}</h3><p class="dlg-sub">${esc(c.sector)}</p>
        <div class="dlg-body"><div class="dlg-ph"><img src="${st.img}" alt="${esc(c.name)}"></div>
        ${c.text.map(p => `<p>${esc(p)}</p>`).join('')}</div>
        <ul class="tf-list">${c.list.map((x, i) => `<li><span>${esc(k[i])}</span>${esc(x)}</li>`).join('')}</ul>
        <div class="dlg-foot"><a class="btn btn--acc" href="#brief" data-close>${esc(t('work.similar'))}<svg class="ico ico-arrow"><use href="#i-arrow"/></svg></a></div>`;
    }
    if (st.type === 'note') {
      const p = t('jr.posts')[st.i];
      const df = new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'long', year: 'numeric' });
      return `<p class="dlg-eyebrow">${esc(p.cat)} · ${esc(df.format(new Date(p.date + 'T12:00:00')))} · ${p.min} ${esc(t('jr.read'))}</p>
        <h3 id="dlg-title">${esc(p.title)}</h3>
        <div class="dlg-body">${p.body.map(x => `<p>${esc(x)}</p>`).join('')}</div>
        <div class="dlg-foot"><a class="btn btn--line" href="#brief" data-close>${esc(t('cta.start'))}<svg class="ico ico-arrow"><use href="#i-arrow"/></svg></a></div>`;
    }
    const d = t('legal.docs')[st.id];
    return `<p class="dlg-eyebrow">${esc(t('legal.note'))}</p>
      <h3 id="dlg-title">${esc(d.title)}</h3>
      <div class="dlg-body">${d.body.map(([h, p]) => `<h4>${esc(h)}</h4><p>${esc(p)}</p>`).join('')}</div>`;
  }
  function openDialog(st, refresh) {
    dlgState = st;
    dlgContent.innerHTML = dialogHTML(st);
    if (refresh) return;
    if (!dlg.open) { dlg.showModal(); root.classList.add('is-locked'); }
    $('.dlg-in', dlg).scrollTop = 0;
    $('#dlg-close').focus();
  }
  const closeDialog = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => { dlgState = null; root.classList.remove('is-locked'); });
  $('#dlg-close').addEventListener('click', closeDialog);
  dlg.addEventListener('click', e => {
    if (e.target === dlg) return closeDialog(); // backdrop
    const a = e.target.closest('[data-close]');
    if (a) { e.preventDefault(); closeDialog(); setTimeout(() => $(a.getAttribute('href')).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), 60); }
  });
  $$('[data-legal]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openDialog({ type: 'legal', id: a.dataset.legal }); }));
  function openFromHash() {
    const h = location.hash.slice(1);
    if (['terms', 'privacy', 'imprint'].includes(h)) openDialog({ type: 'legal', id: h });
    else if (h === 'case-halden') openDialog({ type: 'case', id: 'halden', img: 'assets/img/work-halden-web.webp' });
    else if (h === 'case-norda') openDialog({ type: 'case', id: 'norda', img: 'assets/img/work-norda.webp' });
    else if (/^note-[1-4]$/.test(h)) openDialog({ type: 'note', i: +h.slice(5) - 1 });
  }

  /* ================= Cookie settings ================= */
  const ck = $('#cookie'), ckOpen = $('#cookie-open'), ckSw = $('[data-ck]', ck), ckSave = $('#cookie-save');
  const setCk = open => { ck.classList.toggle('is-open', open); ck.setAttribute('aria-hidden', String(!open)); if (open) ckSw.focus(); };
  ckOpen.addEventListener('click', () => setCk(true));
  ckSw.addEventListener('click', () => ckSw.setAttribute('aria-checked', String(ckSw.getAttribute('aria-checked') !== 'true')));
  ckSave.addEventListener('click', () => {
    store.set('moult-cookies', ckSw.getAttribute('aria-checked'));
    ckSave.textContent = t('ck.saved') + ' ✓';
    setTimeout(() => { setCk(false); ckSave.textContent = t('ck.save'); ckOpen.focus(); }, 700);
  });
  ck.addEventListener('keydown', e => { if (e.key === 'Escape') { setCk(false); ckOpen.focus(); } });
  document.addEventListener('click', e => { if (ck.classList.contains('is-open') && !ck.contains(e.target) && e.target !== ckOpen) setCk(false); });
  if (store.get('moult-cookies') === 'true') ckSw.setAttribute('aria-checked', 'true');

  // texts in the chosen language right away, before fonts finish loading
  applyLang(lang, { silent: true });
})();
