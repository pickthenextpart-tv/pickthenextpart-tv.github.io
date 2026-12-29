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
  let ep = null, open = false;
  const data = await (await fetch('stories.json')).json();
  const story = data.stories[0];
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
    const next = story.episodes.find(e => e.id === ep.choices[k].next && e.video);
    if (next) { load(next); vid.play(); return; }
    vid.pause(); showPick(k);
    if (matchMedia('(max-width:899px)').matches) $('res').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  function load(e) {
    const first = !ep; ep = e; open = false;
    $('eptag').textContent = e.title; $('title').textContent = story.title;
    if (!first || vid.getAttribute('src') !== e.video) { vid.src = e.video; vid.poster = e.poster; }
    $('q').textContent = e.question || '';
    $('opts').hidden = $('res').hidden = true; $('skip').hidden = $('hint').hidden = !e.choices;
    zones.forEach(z => z.hidden = true);
    $('opts').replaceChildren(...Object.entries(e.choices || {}).map(([k, c]) => {
      const b = make('button', 'opt'); b.dataset.k = k; b.setAttribute('aria-pressed', 'false');
      b.append(make('b', '', k), make('span', '', c.text)); b.onclick = () => pick(k); return b;
    }));
    const saved = store.get(key(e)); if (saved && e.choices?.[saved]) showPick(saved);
    list();
  }
  function list() {
    $('list').replaceChildren(...story.episodes.map(e => {
      const li = make('li'), row = make(e.video ? 'button' : 'div', 'ep'), mid = make('span');
      if (e.video) { const i = make('img'); i.src = e.poster; i.alt = ''; row.append(i); row.setAttribute('aria-current', e === ep); }
      else row.append(make('span', 'no px', '?'));
      mid.append(make('h3', '', e.title), make('span', '', e.note));
      row.append(mid, make('span', 'px', e.video ? e.length : 'Coming soon'));
      if (e.video) row.onclick = () => { if (e !== ep) load(e); vid.currentTime = 0; vid.play(); $('tv').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      li.append(row); return li;
    }));
  }

  const toggle = () => vid.paused ? vid.play() : vid.pause();
  $('big').onclick = $('play').onclick = vid.onclick = toggle;
  $('mute').onclick = () => { vid.muted = !vid.muted; };
  vid.onvolumechange = () => icon($('mute'), vid.muted ? 'off' : 'on', vid.muted ? 'Unmute' : 'Mute');
  vid.onplay = () => { $('big').hidden = true; $('bar').hidden = false; icon($('play'), 'pause', 'Pause'); };
  vid.onpause = () => { icon($('play'), 'play', 'Play'); $('big').hidden = vid.currentTime >= (ep.choiceAt || Infinity); };
  vid.ontimeupdate = () => {
    if (vid.duration) $('seek').value = vid.currentTime / vid.duration * 1000;
    const at = ep.choices && vid.currentTime >= ep.choiceAt;
    zones.forEach(z => z.hidden = !(at && vid.currentTime >= ep.choiceAt + (z.dataset.k === 'B' ? 1.9 : 0)));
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
  load(story.episodes[0]);
})();
