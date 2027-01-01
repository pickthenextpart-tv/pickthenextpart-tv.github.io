// Stories and episodes live in stories.json. Nothing here needs changing to add one.
(async () => {
  const $ = id => document.getElementById(id);
  const icons = {
    play: 'M2 0h2v1h2v1h2v1h2v1h1v1h1v2h-1v1h-1v1H8v1H6v1H4v1H2z',
    pause: 'M2 1h3v10H2zM7 1h3v10H7z',
    on: 'M1 4h2V3h1V2h2v8H4V9H3V8H1zM8 4h1v4H8zM10 2h1v8h-1z',
    off: 'M1 4h2V3h1V2h2v8H4V9H3V8H1zM7 4h1v1h1v1h1V5h1V4h1v1h-1v1h-1v1h1v1h1v1h-1V8h-1V7H9v1H8v1H7V8h1V7h1V6H8V5H7z'
  };
  const icon = (el, name, label) => {
    el.innerHTML = `<svg viewBox="0 0 12 12" fill="currentColor" shape-rendering="crispEdges"><path d="${icons[name]}"/></svg>`;
    el.setAttribute('aria-label', label);
  };
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }
  };
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  const vid = $('vid'), zones = [...document.querySelectorAll('.zone')];
  let story = null, ep = null, open = false;
  const data = await (await fetch('stories.json', { cache: 'no-cache' })).json();
  if (data.instagram) document.querySelectorAll('[data-ig]').forEach(a => a.href = data.instagram);
  document.querySelectorAll('[data-yt]').forEach(a => { if (data.youtube) a.href = data.youtube; else a.hidden = true; });
  const key = e => `pick:${story.id}:${e.id}`;

  const showChoice = () => {
    if (open || !ep.choices) return;
    open = true;
    $('skip').hidden = $('hint').hidden = true;
    $('opts').hidden = false;
  };
  const showPick = k => {
    showChoice();
    const c = ep.choices[k];
    document.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
    $('rimg').src = c.image; $('rtext').textContent = c.then;
    $('vote').textContent = `Vote ${k} on Instagram`;
    $('voteyt').textContent = `Vote ${k} on YouTube`;
    $('vote').hidden = $('rnote').hidden = !!c.next;
    $('voteyt').hidden = !!c.next || !data.youtube;
    $('res').hidden = false;
  };
  const pick = k => {
    store.set(key(ep), k);
    const next = story.episodes.find(e => e.id === ep.choices[k].next && (e.video || e.locked));
    if (next) { go(next); if (next.locked) $('lock').scrollIntoView({ behavior: 'smooth', block: 'center' }); else vid.play(); return; }
    vid.pause(); showPick(k);
    if (matchMedia('(max-width:899px)').matches) $('res').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Paid extra endings: the file on the site is encrypted, and the code a buyer receives opens it here.
  const codeKey = e => `code:${story.id}:${e.id}`, clean = c => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const opened = {};
  async function unlock(e, code) {
    const res = await fetch(e.locked); if (!res.ok) throw new Error('net');
    const b = new Uint8Array(await res.arrayBuffer());
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(clean(code)), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b.slice(0, 16), iterations: 300000 }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const mp4 = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(16, 28) }, k, b.slice(28));
    return URL.createObjectURL(new Blob([mp4], { type: 'video/mp4' }));
  }
  function lockPanel(e) {
    const locked = !!e.locked && !opened[e.locked];
    $('lock').hidden = !locked; $('pickbox').hidden = !!e.locked; $('tv').classList.toggle('locked', locked);
    if (!locked) return;
    $('ltitle').textContent = e.title; $('ltext').textContent = e.lockText || e.note;
    $('buy').hidden = !e.buy; if (e.buy) $('buy').href = e.buy;
    $('buy').textContent = 'Unlock' + (e.price ? ' for ' + e.price : ''); $('soon').hidden = !!e.buy; $('pay').hidden = !e.buy;
    $('lmsg').textContent = ''; $('code').value = store.get(codeKey(e)) || '';
  }
  $('codeform').onsubmit = async ev => {
    ev.preventDefault();
    const e = ep, btn = $('open'); if (!clean($('code').value)) { $('lmsg').textContent = 'Type the code from your receipt.'; return; }
    btn.disabled = true; $('lmsg').textContent = 'Opening...';
    try {
      opened[e.locked] = await unlock(e, $('code').value); store.set(codeKey(e), $('code').value);
      if (ep === e) { load(e); $('tv').scrollIntoView({ behavior: 'smooth', block: 'center' }); vid.play()?.catch?.(() => {}); }
    } catch (err) { $('lmsg').textContent = err.name === 'OperationError' ? 'That code did not work. Check it against your receipt.' : 'Could not load the ending. Check your connection and try again.'; }
    btn.disabled = false;
  };

  $('hl').onclick = ev => { ev.preventDefault(); $('helpbox').scrollIntoView({ behavior: 'smooth' }); };

  function load(e) {
    ep = e; open = false; const src = e.locked ? opened[e.locked] : e.video;
    $('eptag').textContent = e.title; $('title').textContent = story.title; $('blurb').textContent = story.blurb || story.hook;
    vid.pause(); vid.poster = e.poster; if (src) vid.src = src; else { vid.removeAttribute('src'); vid.load(); }
    $('big').hidden = !src; $('bar').hidden = true; $('seek').value = 0; lockPanel(e);
    $('q').textContent = e.question || '';
    $('opts').hidden = $('res').hidden = true; $('skip').hidden = $('hint').hidden = !e.choices;
    zones.forEach(z => { z.hidden = true; z.style.top = e.zone ? e.zone[0] + '%' : ''; z.style.height = e.zone ? e.zone[1] + '%' : ''; });
    $('opts').replaceChildren(...Object.entries(e.choices || {}).map(([k, c]) => {
      const b = make('button', 'opt'); b.dataset.k = k; b.setAttribute('aria-pressed', 'false');
      b.append(make('b', '', k), make('span', '', c.text)); b.onclick = () => pick(k); return b;
    }));
    const saved = store.get(key(e)); if (saved && e.choices?.[saved]) showPick(saved);
    list();
  }
  function list() {
    $('list').replaceChildren(...story.episodes.map(e => {
      const li = make('li'), row = make(e.video || e.locked ? 'button' : 'div', 'ep'), mid = make('span');
      if (e.video || e.locked) { const i = make('img'); i.src = e.poster; i.alt = ''; row.append(i); row.setAttribute('aria-current', e === ep); }
      else row.append(make('span', 'no px', '?'));
      mid.append(make('h3', '', e.title), make('span', '', e.note));
      row.append(mid, make('span', 'px', e.locked && !opened[e.locked] ? 'Unlock' : e.video || e.locked ? e.length : 'Coming soon'));
      if (e.locked && !opened[e.locked]) row.onclick = () => { go(e); $('lock').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      else if (e.video || e.locked) row.onclick = () => { if (e !== ep) go(e); vid.currentTime = 0; vid.play(); $('tv').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      li.append(row); return li;
    }));
  }

  const toggle = () => !vid.getAttribute('src') ? 0 : vid.paused ? vid.play() : vid.pause();
  $('big').onclick = $('play').onclick = vid.onclick = toggle;
  $('mute').onclick = () => { vid.muted = !vid.muted; };
  vid.onvolumechange = () => icon($('mute'), vid.muted ? 'off' : 'on', vid.muted ? 'Unmute' : 'Mute');
  vid.onplay = () => { $('big').hidden = true; $('bar').hidden = false; icon($('play'), 'pause', 'Pause'); };
  vid.onpause = () => { icon($('play'), 'play', 'Play'); $('big').hidden = vid.currentTime >= (ep.choiceAt || Infinity); };
  vid.ontimeupdate = () => {
    if (vid.duration) $('seek').value = vid.currentTime / vid.duration * 1000;
    const at = ep.choices && vid.currentTime >= ep.choiceAt;
    zones.forEach(z => z.hidden = !(at && vid.currentTime >= ep.choiceAt + (z.dataset.k === 'B' ? ep.bAfter ?? 1.9 : 0)));
    if (at) { showChoice(); if (vid.paused) $('big').hidden = true; }
  };
  $('seek').oninput = e => { if (vid.duration) vid.currentTime = e.target.value / 1000 * vid.duration; };
  $('full').onclick = () => { try { (vid.requestFullscreen?.() || vid.webkitEnterFullscreen?.())?.catch?.(() => {}); } catch {} };
  $('skip').onclick = () => { showChoice(); vid.currentTime = ep.choiceAt; vid.play(); };
  $('again').onclick = () => { vid.currentTime = 0; vid.play(); $('tv').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  zones.forEach(z => z.onclick = () => pick(z.dataset.k));
  $('share').onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); $('share').textContent = 'Copied'; } catch { $('share').textContent = 'Copy it from the address bar'; }
    setTimeout(() => $('share').textContent = 'Copy link', 2000);
  };
  icon($('mute'), 'on', 'Mute'); icon($('play'), 'play', 'Play');

  // Pages: #home, #story-id, or #story-id-2 for a given episode.
  const ready = s => (s.episodes || []).filter(e => e.video || e.locked);
  const link = (s, e) => '#' + s.id + (e && e !== ready(s)[0] ? '-' + e.id : '');
  const go = e => { history.replaceState(null, '', link(story, e)); load(e); };
  const card = s => {
    const n = ready(s).filter(e => e.video).length, li = make('li'), c = make(n ? 'a' : 'div', 'card' + (n ? '' : ' soon'));
    const pic = make('span', 'pic'), i = make('img'), txt = n ? n + ' episodes' : 'Coming soon';
    if (n) c.href = link(s);
    i.src = s.poster; i.alt = '';
    pic.append(i);
    if (n !== 1) pic.append(make('span', 'flag px' + (n ? '' : ' soon'), txt)); // covers already say Episode 1
    c.append(pic, make('h3', '', s.title), make('p', '', s.hook)); li.append(c); return li;
  };
  const order = l => [...l.filter(s => ready(s).length), ...l.filter(s => !ready(s).length)];
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    const s = data.stories.find(s => ready(s).length && (h === s.id || h.startsWith(s.id + '-')));
    const top = document.querySelector('.top');
    $('home').hidden = !!s; $('show').hidden = $('episodes').hidden = $('more').hidden = !s;
    top.classList.toggle('home', !s);
    vid.pause();
    if (!s) {
      story = null; $('castbox').hidden = true;
      top.style.backgroundImage = top.style.backgroundColor = '';
      document.title = 'Pick the Next Part';
    } else {
      story = s;
      top.style.backgroundImage = s.room ? `url("${encodeURI(s.room)}")` : 'none';
      top.style.backgroundColor = s.wall || '';
      document.title = s.title + ' | Pick the Next Part';
      $('castbox').hidden = !s.cast?.length;
      $('cast').replaceChildren(...(s.cast || []).map(p => {
        const li = make('li'), i = make('img'); i.src = p.image; i.alt = '';
        li.append(i, make('h3', '', p.name), make('p', '', p.about)); return li;
      }));
      $('shelf2').replaceChildren(...order(data.stories.filter(o => o !== s)).map(card));
      load(ready(s).find(e => link(s, e) === '#' + h) || ready(s)[0]);
    }
    scrollTo(0, 0);
  }
  $('shelf').replaceChildren(...order(data.stories).map(card));
  addEventListener('hashchange', route);
  route();
})();
