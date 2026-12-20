// Decorative line artwork. Existing button labels and link destinations stay intact.
(() => {
  'use strict';
  const shapes = {
    'file-lines': '<path class="pane" d="M6 2h13l7 7v21H6z"/><path d="M19 2v8h7M11 14h10M11 19h10M11 24h6"/><path class="signal" d="M7 19h17"/>',
    scroll: '<path class="pane" d="M8 3h18a3 3 0 0 1 3 3v4h-6v15a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4v-3h4V6a3 3 0 0 1 3-3Z"/><path d="M23 10V6a3 3 0 0 1 3-3M6 22h9v3a4 4 0 0 0 4 4M10 9h9m-9 5h9m-9 4h5"/><path class="signal" d="M7 14h15"/>',
    'graduation-cap': '<path class="pane" d="M1 11 16 4l15 7-15 7zM7 14v9q9 7 18 0v-9"/><path d="m16 11 13 2v8"/><path class="spark" d="m29 21-1 4h2Z"/>',
    code: '<path class="pane" d="M2 5h28v22H2z"/><path d="M2 10h28M6 7.5h.1M10 7.5h.1M10 15l-4 4 4 4m12-8 4 4-4 4"/><path class="spark" d="m18 14-4 10"/>',
    brain: '<path class="pane" d="M16 6a4 4 0 0 0-8 0Q3 7 4 13q-5 5 1 9 0 6 5 6 4 4 6-1 2 5 6 1 5 0 5-6 6-4 1-9 1-6-4-7a4 4 0 0 0-8 0Z"/><path d="M16 6v21M8 6q0 4 4 5v3M4 13l5 2m-4 7 6-3v4M24 6q0 4-4 5v3m8-1-5 2m4 7-6-3v4"/><g class="spark"><circle cx="11" cy="19" r="1.4"/><circle cx="20" cy="13" r="1.4"/><circle cx="21" cy="23" r="1.4"/></g>',
    'arrow-right': '<path class="slide" d="M3 16h25M18 6l10 10-10 10"/>',
    'book-open': '<path class="pane" d="M16 8Q8 3 2 5v21q8-2 14 2 6-4 14-2V5q-6-2-14 3Z"/><path d="M16 8v20m-10-17 6 1m-6 4 6 1m8-5 6-1m-6 6 6-1"/><path class="signal" d="M4 16h24"/>',
    microphone: '<rect class="pane" x="10" y="2" width="12" height="19" rx="6"/><path d="M6 14a10 10 0 0 0 20 0M16 24v6m-6 0h12"/><path class="spark" d="M10 9h4m4 0h4m-12 4h4m4 0h4"/>',
    'chalkboard-user': '<path class="pane" d="M4 11V4h26v20H19"/><circle cx="9" cy="16" r="4"/><path d="M2 29a7 7 0 0 1 14 0M15 9h10m-7 5h7"/><path class="spark" d="m15 23 6-5"/>',
    lock: '<rect class="pane" x="5" y="13" width="22" height="16" rx="3"/><path d="M9 13V9a7 7 0 0 1 14 0v4"/><g class="spark"><circle cx="16" cy="20" r="2"/><path d="M16 22v3"/></g>',
    'location-dot': '<path class="pane" d="M16 30S5 18 5 12a11 11 0 0 1 22 0c0 6-11 18-11 18Z"/><circle class="spark" cx="16" cy="12" r="4"/>',
    'building-columns': '<path class="pane" d="M2 10 16 2l14 8v2H2Z"/><path d="M3 29h26M7 16v9m6-9v9m6-9v9m6-9v9"/>',
    envelope: '<rect class="pane" x="2" y="6" width="28" height="20" rx="3"/><path d="m3 8 13 10L29 8"/>',
    download: '<path d="M3 20v7h26v-7"/><path class="drop" d="M16 2v18M8 13l8 8 8-8"/>',
    'file-pdf': '<path class="pane" d="M6 2h13l7 7v21H6z"/><path d="M19 2v8h7M10 22l10-10m-8 0h8v8"/>',
    language: '<path d="M2 7h16M10 3v4m5 0Q13 19 3 23M6 11q3 6 9 9m0 9 7-17 8 17m-12-6h9"/>',
    link: '<path d="m14 10 5-5a6 6 0 0 1 8 8l-6 6m-3 3-5 5a6 6 0 0 1-8-8l6-6m0 8 10-10"/>',
    calendar: '<rect class="pane" x="3" y="6" width="26" height="23" rx="3"/><path d="M9 2v8M23 2v8M3 13h26M10 20h1m5 0h1m5 0h1"/>',
    'rss-square': '<circle cx="6" cy="26" r="2"/><path d="M4 15a13 13 0 0 1 13 13M4 5a23 23 0 0 1 23 23"/>',
    globe: '<circle class="pane" cx="16" cy="16" r="14"/><ellipse cx="16" cy="16" rx="6" ry="14"/><path d="M2 16h28M5 8q11 5 22 0M5 24q11-5 22 0"/>',
    football: '<circle class="pane" cx="16" cy="16" r="14.5"/><path class="leather"/><path class="seams"/>'
  };
  shapes['file-text'] = shapes['file-lines'];
  const palette = document.createElementNS('http://www.w3.org/2000/svg','svg');
  palette.setAttribute('aria-hidden','true');
  palette.setAttribute('width','0');
  palette.setAttribute('height','0');
  palette.style.position = 'absolute';
  palette.innerHTML = '<defs><linearGradient id="holo-edge" gradientUnits="userSpaceOnUse" x1="7" y1="2" x2="22" y2="30"><stop stop-color="#ecffff"/><stop offset=".34" stop-color="#68ecff"/><stop offset=".68" stop-color="#86cdff"/><stop offset="1" stop-color="#c3a3ff"/></linearGradient><linearGradient id="holo-glass" x2=".25" y2="1"><stop stop-color="#80f4ff" stop-opacity=".34"/><stop offset=".48" stop-color="#28aaff" stop-opacity=".08"/><stop offset="1" stop-color="#9882ff" stop-opacity=".36"/></linearGradient></defs>';
  document.body.prepend(palette);

  const emblem = '.home-card__icon, .cv-doc__icon, .locked-post__icon, .home-feature__arrow';
  const targets = document.querySelectorAll('i[class*="fa-"], .home-about__icon, .vg-trigger > svg');
  targets.forEach((icon,index) => {
    const name = icon.matches('.home-about__icon') ? 'football' : icon.matches('svg') ? 'globe' :
      Object.keys(shapes).find(key => icon.classList.contains('fa-' + key));
    if (!name) {
      icon.classList.add('holo-brand');
      return;
    }
    const badge = icon.matches('.home-about__icon, .orbit-empty i') ? icon : icon.closest(emblem);
    const glyph = document.createElement('span');
    glyph.className = 'holo-glyph';
    glyph.setAttribute('aria-hidden','true');
    glyph.style.setProperty('--lag',(-index * .53) + 's');
    glyph.innerHTML = '<svg viewBox="0 0 32 32" focusable="false">' + shapes[name] + '</svg>';
    if (badge) {
      badge.classList.add('holo-projector');
      badge.replaceChildren(glyph);
    } else if (icon.matches('svg')) {
      icon.replaceWith(glyph);
    } else {
      icon.classList.add('holo-inline');
      icon.replaceChildren(glyph);
    }
  });

  // Keep the two navigation beacons aligned with the existing HUD graphics.
  for (const block of document.querySelectorAll('.hero, .home-about__aside')) {
    const beacon = document.createElement('span');
    beacon.className = 'holo-beacon';
    beacon.setAttribute('aria-hidden','true');
    block.append(beacon);
  }
  const guestbook = document.querySelector('.topbar__links .vg-trigger');
  if (guestbook) guestbook.setAttribute('aria-label','Guestbook');

  // A rotating truncated icosahedron. Each original vertex becomes one
  // pentagonal panel, with the remaining thirds of the edges forming seams.
  const ball = document.querySelector('.home-about__icon .holo-glyph');
  if (!ball) return;
  const seams = ball.querySelector('.seams'), panels = ball.querySelector('.leather');
  const vertices = [[0,0,1]];
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 - 80) * Math.PI / 180;
    vertices.push([2*Math.cos(a),2*Math.sin(a),1].map(c=>c/Math.sqrt(5)));
  }
  vertices.push(...vertices.map(p=>p.map(c=>-c)));
  const faces = [], edges = [];
  const dot = (a,b) => a.reduce((v,c,i)=>v+c*b[i],0);
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
  const trim = (v,w) => {
    const p = v.map((c,k)=>2*c+w[k]);
    const length = Math.hypot(...p);
    return p.map(c=>c/length);
  };
  vertices.forEach((v,i)=>{
    const near = vertices.filter(w=>v!==w && dot(v,w)>.4);
    const u = cross(v,near[0]), t = cross(v,u);
    const angle = w=>Math.atan2(dot(w,u),dot(w,t));
    near.sort((a,b)=>angle(a)-angle(b));
    faces.push(near.map(w=>trim(v,w)));
    near.forEach(w=>{ if (i < vertices.indexOf(w)) edges.push([trim(v,w),trim(w,v)]); });
  });
  function render(angle) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const project = ([x,y,z]) => {
      const u = x*cos+z*sin;
      return [(16+14.5*(.96*u-.28*y)).toFixed(2),(16+14.5*(.28*u+.96*y)).toFixed(2),z*cos-x*sin];
    };
    const path = polygon => {
      const points = polygon.map(project);
      if (points.reduce((s,p)=>s+p[2],0) < 0) return '';
      return 'M'+points.map(([x,y])=>x+' '+y).join('L')+(points.length>2?'Z':'');
    };
    panels.setAttribute('d',faces.map(path).join(''));
    seams.setAttribute('d',edges.map(path).join(''));
  }
  let angle = 0, last = 0, frame, visible = true;
  function tick(now) {
    if (now-last >= 50) {
      if (last) angle += Math.min(100,now-last)*.00048;
      render(angle);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    last = 0;
    if (visible && !document.hidden && getComputedStyle(document.body).getPropertyValue('--motion').trim() !== 'paused') frame = requestAnimationFrame(tick);
  }
  render(0);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['style']});
  document.addEventListener('visibilitychange',sync);
  if (window.IntersectionObserver) new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting;
    sync();
  }).observe(ball);
  sync();
})();
