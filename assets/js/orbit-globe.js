// Natural Earth geometry via world-atlas 2, projected onto a lit sphere.
(() => {
  'use strict';
  const home = 'https://zzj637.github.io';
  const api = 'https://zijian-orbit-visitors.mobilelatch32.chatgpt.site/api/';
  const directory = new URL('orbit-cities.json', document.currentScript.src);
  const texture = new URL('../../images/orbit-earth.webp', document.currentScript.src);
  const logo = document.querySelector('button.hero__monogram');
  const actions = document.querySelector('.hero__actions');
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = actions ? 'vg-trigger home-btn' : 'vg-trigger';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="5" ry="10"/><path d="M2 12h20M4 6.5q8 3 16 0M4 17.5q8-3 16 0"/></svg>Guestbook';
  if (actions) actions.append(trigger);
  else if (!logo) {
    const footer = document.querySelector('.page__footer footer, .topbar__links, .page__footer');
    if (footer) footer.append(trigger);
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'vg-modal';
  dialog.setAttribute('aria-labelledby', 'vg-title');
  dialog.innerHTML = `
    <div class="vg-dim"></div>
    <div class="vg-shell">
      <div class="vg-bar">
        <h2 id="vg-title">Visitor globe</h2>
        <button type="button" class="vg-close" aria-label="Close visitor globe" autofocus>×</button>
      </div>
      <div class="vg-columns">
        <section class="vg-map" aria-label="Visits by city or region">
          <div class="vg-line"><span class="vg-label">Earth</span><span class="vg-total" aria-live="polite">Connecting…</span></div>
          <div class="vg-stage">
            <div class="vg-disc"><canvas width="448" height="448" tabindex="0" role="img" aria-label="Visitor globe. Drag or use the arrow keys to rotate."></canvas></div>
          </div>
          <div class="vg-tools">
            <button type="button" class="vg-spin" aria-label="Pause rotation">Ⅱ</button>
            <span class="vg-hint">Drag to rotate</span>
          </div>
          <div class="vg-pins"></div>
          <details class="vg-share">
            <summary>Share my city</summary>
            <p class="vg-note">Choose a city to add a permanent public pin. No GPS or street address. Pins do not add visits.</p>
            <input type="search" placeholder="City name in English or Pinyin" aria-label="Search cities" maxlength="60" autocomplete="off">
            <div class="vg-options"></div>
            <span class="vg-result vg-note" role="status"></span>
            <button type="button" class="vg-send vg-confirm" hidden>Publish city pin</button>
            <p class="vg-note">City data from <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
          </details>
          <h3 class="vg-regions-label">Cities &amp; regions</h3>
          <div class="vg-regions"></div>
          <p class="vg-note">Approximate network location per session. Older visits and some networks show only a country. No IP addresses are stored in the visitor database.</p>
        </section>
        <section class="vg-book" aria-labelledby="vg-book-title">
          <div class="vg-line">
            <h3 id="vg-book-title">Guestbook</h3>
            <button type="button" class="vg-refresh">Refresh</button>
          </div>
          <form>
            <label for="vg-name">Name (optional)</label>
            <input id="vg-name" name="nickname" maxlength="32" placeholder="Anonymous" autocomplete="off">
            <label for="vg-message">Message <span class="vg-count">0 / 400</span></label>
            <textarea id="vg-message" name="message" rows="3" placeholder="Leave a note for Zijian…" maxlength="400" required></textarea>
            <input class="vg-honey" name="website" aria-hidden="true" tabindex="-1" autocomplete="off">
            <button type="submit" class="vg-send">Post message ↗</button>
            <p class="vg-note">Your name and message will be public. Plain text only, no links.</p>
            <p class="vg-status" role="status"></p>
          </form>
          <div class="vg-feed" aria-label="Recent messages"></div>
        </section>
      </div>
    </div>`;
  document.body.append(dialog);
  const $ = selector => dialog.querySelector(selector);
  const pane = $('.vg-shell');
  const form = $('form');
  const field = $('#vg-message');
  const feed = $('.vg-feed');
  const regionList = $('.vg-regions');
  const badge = logo && logo.querySelector('canvas');
  const large = $('.vg-disc canvas');
  const spin = $('.vg-spin');
  const radians = Math.PI / 180;
  const coords = window.orbitRegions || {};
  const paused = () => document.body.style.getPropertyValue('--motion') === 'paused'
    || (!document.body.style.getPropertyValue('--motion') && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let longitude = 108, latitude = 19, turning, dragging, focus, frame, last = 0;
  let regions = [], messages = [], selected, image, map, mini, visible = true;

  // Cache inverse orthographic coordinates and sunlight. Rotation about the
  // polar axis then requires only a horizontal texture offset per frame.
  function sphere(canvas) {
    const ctx = canvas.getContext('2d');
    const n = canvas.width, radius = n / 2;
    const frame = ctx.createImageData(n, n);
    const pixels = frame.data;
    const indices = new Int32Array(n * n);
    const shade = new Float32Array(n * n);
    const haze = new Float32Array(n * n);
    let tilt;
    function project() {
      tilt = latitude;
      const angle = latitude * radians, cos = Math.cos(angle), sin = Math.sin(angle);
      for (let y = 0; y < n; y++) {
        const v = 1 - (y + .5) / radius;
        for (let x = 0; x < n; x++) {
          const u = (x + .5) / radius - 1, i = y * n + x;
          const sq = 1 - u*u - v*v;
          if (sq <= 0) { indices[i] = -1; continue; }
          const w = Math.sqrt(sq);
          const tx = (1024 + Math.atan2(u, w*cos - v*sin) * 1024 / Math.PI) | 0;
          const ty = (512 - Math.asin(v*cos + w*sin) * 1024 / Math.PI) | 0;
          indices[i] = Math.min(1023,ty) * 2048 + (tx & 2047);
          const sunlight = -.54*u + .42*v + .72*w;
          shade[i] = .36 + .81 * Math.max(0, sunlight) + .15*w;
          haze[i] = 70 * Math.pow(1-w, 2.6) + 115 * Math.pow(1-w, 9);
          pixels[4*i+3] = 255;
        }
      }
    }
    return (now) => {
      if (tilt !== latitude) project();
      const offset = Math.round(longitude*2048/360);
      for (let i=0; i<indices.length; i++) {
        const coord = indices[i];
        if (coord < 0) continue;
        const source = 4 * ((coord & ~2047) + ((coord + offset) & 2047));
        const dest = i*4, k = shade[i], rim = haze[i];
        pixels[dest] = image[source]*k + rim*.59;
        pixels[dest+1] = image[source+1]*k + rim;
        pixels[dest+2] = image[source+2]*k + rim*1.55 + 14;
      }
      ctx.putImageData(frame, 0, 0);
      if (canvas === large) markers(ctx, radius, now);
      canvas.parentNode.classList.add('vg-ready');
    };
  }

  function markers(ctx, radius, now) {
    const tilt = latitude * radians;
    for (const {region} of [...pins, ...regions]) {
      if (!coords[region]) continue;
      const lat = coords[region][0]*radians, dl = (coords[region][1]-longitude)*radians;
      const z = Math.cos(lat)*Math.cos(dl), y = Math.sin(lat);
      if (z * Math.cos(tilt) + y * Math.sin(tilt) < .05) continue;
      const px = radius*(1 + Math.cos(lat)*Math.sin(dl));
      const py = radius*(1 - (y * Math.cos(tilt) - z * Math.sin(tilt)));
      const color = selected === region ? '#fff094' : region.startsWith('g') ? '#70ebff' : '#ffba5f';
      const r = turning ? 9 + 5*Math.sin(now/460)**2 : 10;
      ctx.save();
      ctx.fillStyle = '#fffce3';
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, py, 4.5, 0, 2*Math.PI); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 1.8; ctx.globalAlpha = .83;
      ctx.beginPath(); ctx.arc(px, py, r, 0, 2*Math.PI); ctx.stroke();
      ctx.restore();
    }
  }
  function paint(now = performance.now()) {
    if (!image) return;
    if (dialog.open) (map ||= sphere(large))(now);
    else if (badge) (mini ||= sphere(badge))(now);
  }
  function run(now) {
    if (now - last > (dialog.open ? 36 : 52)) {
      const dt = last ? Math.min(100, now-last) : 0;
      last = now;
      if (focus) {
        const t = Math.min(1, (now-focus.start)/730), ease = t*t*(3-2*t);
        longitude = focus.lon + ease*focus.distance;
        latitude = Math.round(focus.lat + ease*(focus.target-focus.lat));
        if (t === 1) focus = null;
      } else longitude = (longitude + dt * (dialog.open ? .0055 : .011)) % 360;
      paint(now);
    }
    if (dialog.open && !focus && !turning) return;
    frame = requestAnimationFrame(run);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    paint();
    if (!image || document.hidden) return;
    if (dialog.open ? !dragging && (turning || focus) : badge && visible && !paused()) frame = requestAnimationFrame(run);
  }
  const atlas = new Image();
  atlas.decoding = 'async';
  atlas.onload = () => {
    const surface = document.createElement('canvas');
    surface.width = 2048; surface.height = 1024;
    const ctx = surface.getContext('2d');
    ctx.drawImage(atlas,0,0);
    try { image = ctx.getImageData(0,0,2048,1024).data; }
    catch { $('.vg-hint').textContent = 'Open on the website to rotate'; return; }
    sync();
  };
  atlas.onerror = () => { $('.vg-hint').textContent = 'Map texture unavailable'; };
  atlas.src = texture.href;
  if (logo && window.IntersectionObserver) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!dialog.open) sync();
  }).observe(logo);
  new MutationObserver(sync).observe(document.body, {attributes:true, attributeFilter:['style']});
  document.addEventListener('visibilitychange',sync);

  function rotate(active) {
    turning = active;
    focus = null;
    spin.textContent = active ? 'Ⅱ' : '▶';
    spin.title = active ? 'Pause rotation' : 'Resume rotation';
    spin.setAttribute('aria-label',spin.title);
    sync();
  }
  function choose(region) {
    selected = region;
    for (const button of dialog.querySelectorAll('button[data-region]')) button.setAttribute('aria-pressed',button.dataset.region === region);
    $('.vg-hint').textContent = region ? displayName(region) : 'Drag to rotate';
  }
  function locate(region) {
    rotate(false);
    choose(region);
    const [lat,lon] = coords[region];
    const distance = ((lon - longitude) % 360 + 540) % 360 - 180;
    if (paused()) { longitude = lon; latitude = lat; }
    else focus = {start:performance.now(),lat:latitude,lon:longitude,distance,target:lat};
    sync();
  }
  spin.onclick = () => { choose(null); rotate(!turning); };
  function move(dx,dy) {
    longitude = (longitude+dx)%360;
    latitude = Math.round(Math.max(-85,Math.min(85,latitude+dy)));
    paint();
  }
  large.onkeydown = e => {
    const step = {ArrowRight:[12,0],ArrowLeft:[-12,0],ArrowUp:[0,8],ArrowDown:[0,-8]}[e.key];
    if (!step) return;
    e.preventDefault(); choose(null); rotate(false); move(...step);
  };
  large.onpointerdown = e => {
    if (e.button !== 0 || dragging) return;
    large.setPointerCapture(e.pointerId);
    dragging = { id:e.pointerId, x:e.clientX, y:e.clientY, wasTurning:turning };
    choose(null); rotate(false);
  };
  large.onpointermove = e => {
    if (!dragging || dragging.id !== e.pointerId) return;
    const k = 130 / large.clientWidth;
    move((dragging.x-e.clientX)*k,(e.clientY-dragging.y)*k);
    dragging.x = e.clientX; dragging.y = e.clientY;
  };
  large.onlostpointercapture = () => {
    if (!dragging) return;
    const resume = dragging.wasTurning;
    dragging = null; rotate(resume);
  };

  const names = typeof Intl.DisplayNames === 'function' && new Intl.DisplayNames(['en'], {type:'region'});
  const places = new Map();
  function locationRow({region, province, city, lat, lon, count}) {
    if (!province && !city) return {region, count};
    const key = JSON.stringify([region, province, city]);
    const label = [...new Set([city, province, displayName(region)].filter(Boolean))].join(', ');
    places.set(key, label);
    if (Number.isFinite(lat) && Number.isFinite(lon)) coords[key] = [lat, lon];
    return {region:key, count};
  }
  function displayName(code) {
    if (places.has(code)) return places.get(code);
    if (code === 'XX') return 'Unknown region';
    try { return (names && names.of(code)) || code; } catch { return code; }
  }
  function node(tag, text, style) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (style) element.className = style;
    return element;
  }
  function showRegions() {
    const total = regions.reduce((sum,r)=>sum+r.count,0);
    const mapped = regions.length;
    $('.vg-total').textContent = total.toLocaleString() + ' visit' + (total===1?'':'s') + ' · ' + mapped + ' location' + (mapped===1?'':'s');
    regionList.replaceChildren();
    if (!total) regionList.append(node('p','No visits recorded yet.', 'vg-note'));
    for (const {region,count} of regions) {
      const button = node('button',displayName(region),'vg-region');
      button.type = 'button';
      button.dataset.region = region;
      button.disabled = !coords[region];
      button.setAttribute('aria-pressed',selected === region);
      button.onclick = () => locate(region);
      button.append(node('b',count.toLocaleString()));
      regionList.append(button);
    }
    paint();
  }
  function showMessages() {
    feed.replaceChildren();
    if (!messages.length) feed.append(node('p','Be the first to leave a message.', 'vg-note'));
    for (const {name, message, posted} of messages) {
      const post = node('article','','vg-post');
      const header = document.createElement('header');
      const date = new Date(posted);
      const time = node('time', date.toLocaleDateString('en', {dateStyle:'medium'}));
      time.dateTime = date.toISOString();
      header.append(node('b', name), time);
      post.append(header, node('p',message));
      feed.append(post);
    }
  }
  function status(text,error=false) {
    const label = $('.vg-status');
    label.textContent = text;
    label.toggleAttribute('data-error',error);
  }
  async function request(path,options={}) {
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),10000);
    try {
      const res = await fetch(api+path,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',...options});
      if (!res.ok) throw new Error(String(res.status));
      return await res.json();
    } finally { clearTimeout(timeout); }
  }
  const online = location.origin === home;
  if (!online) {
    const link = node('a','Open the live guestbook ↗');
    link.href = home+'/#globe';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    form.replaceChildren(link);
  }
  let catalog, candidate, pins = [];
  const share = $('.vg-share'), search = $('.vg-share input'), options = $('.vg-options');
  const publish = $('.vg-confirm'), result = $('.vg-result');
  share.hidden = !online;
  function loadCities() {
    if (!catalog) catalog = fetch(directory).then(r=>r.json()).catch(error=>{ catalog = null; throw error; });
    return catalog;
  }
  function cityLabel([city, province, country]) {
    return [...new Set([city, province, displayName(country)].filter(Boolean))].join(', ');
  }
  function showPins(ids, cities) {
    const list = $('.vg-pins');
    list.replaceChildren();
    pins = [];
    for (const id of ids) {
      if (!Object.hasOwn(cities,id)) continue;
      const city = cities[id];
      places.set(id, cityLabel(city));
      coords[id] = city.slice(3);
      pins.push({region:id});
      const button = node('button',displayName(id),'vg-region');
      button.type = 'button';
      button.dataset.region = id;
      button.setAttribute('aria-pressed',selected === id);
      button.onclick = ()=>locate(id);
      list.append(button);
    }
    if (pins.length) list.prepend(node('h3','Shared city pins','vg-regions-label'));
    paint();
  }
  share.ontoggle = () => {
    if (share.open) loadCities().catch(()=>{ result.textContent = 'City list unavailable. Try searching again.'; });
  };
  search.oninput = async () => {
    candidate = null;
    publish.hidden = true;
    options.replaceChildren();
    const q = search.value.trim().toLowerCase();
    result.textContent = q.length < 2 ? 'Type at least two letters.' : 'Searching…';
    if (q.length < 2) return;
    try {
      const cities = await loadCities();
      if (q !== search.value.trim().toLowerCase()) return;
      options.replaceChildren();
      for (const id in cities) {
        if (!cities[id][0].toLowerCase().startsWith(q)) continue;
        const label = cityLabel(cities[id]);
        const button = node('button',label,'vg-region');
        button.type = 'button';
        button.onclick = () => {
          candidate = id;
          options.replaceChildren();
          result.textContent = label;
          publish.hidden = false;
        };
        options.append(button);
        if (options.childElementCount === 8) break;
      }
      result.textContent = options.childElementCount ? '' : 'No matches. Try a nearby city.';
    } catch { result.textContent = 'City list unavailable. Try again.'; }
  };
  publish.onclick = async () => {
    const id = candidate;
    if (!id || publish.disabled) return;
    publish.disabled = search.disabled = true;
    try {
      await request('pin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});
      const cities = await loadCities();
      showPins([...new Set([id,...pins.map(p=>p.region)])], cities);
      locate(id);
      result.textContent = 'Shared ' + displayName(id);
      publish.hidden = true;
      search.value = '';
    } catch { result.textContent = 'Could not share the pin. Try again.'; }
    finally { publish.disabled = search.disabled = false; }
  };
  let visit, loaded = false, revision = 0;
  function countVisit() {
    if (!online || !actions || navigator.webdriver || document.visibilityState !== 'visible' || visit) return;
    const key = 'orbit-home-visit';
    // Reserve the tab before starting the keepalive request. A rapid reload
    // can finish navigation before the first response comes back.
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch { return; }
    visit = request('visit',{method:'POST',keepalive:true}).catch(()=>{
      try { sessionStorage.removeItem(key); } catch { /* Storage was disabled. */ }
      visit = null;
    });
  }
  countVisit();
  document.addEventListener('visibilitychange',countVisit);
  async function refresh() {
    const id = ++revision;
    const refreshButton = $('.vg-refresh');
    refreshButton.disabled = true;
    if (!online) {
      $('.vg-total').textContent = 'Local preview';
      regionList.replaceChildren(node('p','Visit the live site for regional counts.', 'vg-note'));
      refreshButton.hidden = true;
      return;
    }
    if (!loaded) $('.vg-total').textContent = 'Connecting…';
    countVisit();
    try {
      await visit;
      const data = await request('summary');
      if (id !== revision) return;
      regions = (data.locations || data.regions).map(locationRow);
      regions.sort((a,b)=>Number(places.has(b.region))-Number(places.has(a.region)) || b.count-a.count);
      messages = data.messages;
      showRegions(); showMessages();
      loaded = true;
      if (data.pins?.length) loadCities().then(cities=>{
        if (id === revision) showPins([...new Set([...data.pins,...pins.map(p=>p.region)])], cities);
      }).catch(()=>{ $('.vg-pins').textContent = 'City pins unavailable. Try Refresh.'; });
      if ($('.vg-status').hasAttribute('data-error')) status('');
    } catch {
      if (!loaded) {
        $('.vg-total').textContent = 'Stats unavailable';
        regionList.replaceChildren(node('p','Could not load visits.', 'vg-note'));
        feed.replaceChildren(node('p','Guestbook unavailable. Try Refresh.', 'vg-note'));
      } else status('Refresh failed. Showing previously loaded data.',true);
    } finally { refreshButton.disabled = false; }
  }
  $('.vg-refresh').onclick = refresh;
  field.oninput = () => { $('.vg-count').textContent = field.value.length+' / 400'; };
  form.onsubmit = async e => {
    e.preventDefault();
    if (!online) { status('Please post from zzj637.github.io.',true); return; }
    const send = $('.vg-book .vg-send');
    if (send.disabled) return;
    const name = $('#vg-name').value.trim(), message = field.value.trim(), website = $('.vg-honey').value;
    if (!message) { status('Write a message first.',true); field.focus(); return; }
    if ([name,message].some(s=>/https?:\/\/|www\.|<[^>]*>/i.test(s))) {
      status('Use plain text without links.',true); return;
    }
    send.disabled = field.readOnly = $('#vg-name').readOnly = true;
    status('Posting…');
    try {
      const {item} = await request('messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,message,website})});
      revision++;
      messages = [item,...messages.filter(m=>m.id!==item.id)].slice(0,30);
      showMessages(); feed.scrollTop = 0;
      field.value = ''; field.oninput();
      status('Message posted.');
      if (!loaded) refresh();
    } catch (err) {
      status(err.message === '429' ? 'Please wait a moment. Duplicate messages are blocked.' :
        err.message === '400' ? 'Check your name and message. Plain text only.' :
        'Could not confirm your post. Refresh before retrying.', true);
    } finally { send.disabled = field.readOnly = $('#vg-name').readOnly = false; }
  };

  let moving = false;
  // A temporary copy travels between the two projected spheres. It stays in
  // the top layer so even the narrow, scrollable layout cannot crop its path.
  async function transition(opening) {
    if (paused() || !pane.animate) return;
    const a = badge && badge.getBoundingClientRect(), b = large.getBoundingClientRect();
    const timing = {duration:opening?550:390,easing:'cubic-bezier(.22,.75,.18,1)',direction:opening?'normal':'reverse',fill:'both'};
    const effects = [
      $('.vg-dim').animate([{opacity:0},{opacity:1}],timing),
      pane.animate([{opacity:0,transform:'translateY(12px) scale(.955)'},{opacity:1,transform:'none'}],timing)
    ];
    let copy;
    if (badge && image && visible) {
      const dx = a.left+a.width/2-b.left-b.width/2, dy = a.top+a.height/2-b.top-b.height/2;
      if (a.width && b.width && b.top > -b.width/2) {
        copy = document.createElement('canvas');
        copy.width = copy.height = large.width;
        copy.getContext('2d').drawImage(large,0,0);
        Object.assign(copy.style,{position:'fixed',left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.width+'px',borderRadius:'50%',boxShadow:'0 0 28px #69d7ff99',pointerEvents:'none'});
        dialog.append(copy);
        large.parentNode.style.visibility = 'hidden';
        logo.style.visibility = 'hidden';
        effects.push(copy.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+a.width/b.width+')'},{transform:'none'}],timing));
      }
    }
    await Promise.allSettled(effects.map(effect=>effect.finished));
    for (const effect of effects) effect.cancel();
    if (copy) { copy.remove(); large.parentNode.style.visibility = logo.style.visibility = ''; }
  }
  let closeRequested = false;
  async function open() {
    if (dialog.open || moving) return;
    moving = true;
    dialog.showModal();
    pane.scrollTop = 0;
    if (online && !field.value && !$('.vg-book .vg-send').disabled) status('');
    choose(null); rotate(!paused());
    refresh();
    await transition(true);
    moving = false;
    if (closeRequested) close();
  }
  async function close() {
    if (!dialog.open) return;
    if (moving) { closeRequested = true; return; }
    moving = true;
    await transition(false);
    dialog.close();
    dragging = focus = null;
    if (location.hash === '#globe') history.replaceState(null,'',location.pathname+location.search);
    moving = closeRequested = false;
    latitude = 19;
    sync();
  }
  if (logo) logo.onclick = open;
  trigger.onclick = async () => {
    await open();
    if (dialog.open && !closeRequested && matchMedia('(max-width: 780px)').matches) {
      pane.scrollTo({top:$('.vg-book').offsetTop - $('.vg-bar').offsetHeight, behavior: paused()?'instant':'smooth'});
    }
  };
  $('.vg-close').onclick = $('.vg-dim').onclick = close;
  dialog.oncancel = e => { e.preventDefault(); close(); };
  window.addEventListener('hashchange',()=>{ if (location.hash==='#globe') open(); });
  if (location.hash==='#globe') open();
})();
