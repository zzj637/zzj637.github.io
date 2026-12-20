// Transparent foreground for the star field.
(() => {
  'use strict';
  const canvas = document.getElementById('orbit-sky');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const clamp = n => Math.min(1, Math.max(0, n));
  let width = 0, height = 0, scale = 0;
  let enabled = !reduced.matches;
  let frame = 0, last = 0, time = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;

  // Cache the soft halo and diffraction spikes once, not per star and frame.
  function flare(rgb) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const g = sprite.getContext('2d');
    const halo = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    halo.addColorStop(0, '#fff');
    halo.addColorStop(0.09, '#ecfaff');
    halo.addColorStop(0.18, 'rgba(' + rgb + ',.65)');
    halo.addColorStop(0.42, 'rgba(' + rgb + ',.22)');
    halo.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(213,246,255,.65)';
    g.translate(32, 32);
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      g.lineTo(29, 0);
      g.lineTo(1.5, 1.5);
      g.rotate(tau / 4);
    }
    g.fill();
    return sprite;
  }
  const blue = flare('99,202,255');
  const violet = flare('180,143,255');
  // Arc-length samples let a pulse continue into each smaller branch at its fork.
  function networkAnimation(canvas) {
    const g = canvas && canvas.getContext('2d');
    if (!g) return null;
    let visible = true;
    if (window.IntersectionObserver) {
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
    }
    const layer = document.createElement('canvas');
    layer.width = canvas.width;
    layer.height = canvas.height;
    const ink = layer.getContext('2d');
    for (const c of [ink, g]) {
      c.scale(canvas.width / 520, canvas.height / 112);
      c.lineCap = 'round';
      c.lineJoin = 'round';
    }
    const fibers = [], nodes = [];
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const tint = ink.createLinearGradient(0, 0, 520, 0);
    for (const [stop,color] of [[0,'#458df7'],[.28,'#64eaff'],[.52,'#86bcff'],[.8,'#b599ff'],[1,'#7568fa']]) {
      tint.addColorStop(stop,color);
    }
    let seed = 27;
    function random() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    function fiber(parent, index, curve, weight, depth = 0) {
      const root = parent ? parent[index] : {x:0,y:66,d:0};
      path.setAttribute('d', 'M'+root.x+' '+root.y+curve);
      const length = path.getTotalLength();
      const n = Math.ceil(length / 2.3);
      const points = [];
      for (let j=0; j<=n; j++) {
        const t = j/n;
        const p = path.getPointAtLength(length*t);
        const wobble = Math.sin(Math.PI*t)*(.65*Math.sin(length*t*.27)+1.3*Math.sin(length*t*.115));
        points.push({x:p.x,y:p.y+wobble,d:root.d+t*length});
      }
      fibers.push({points,weight,depth});
      return points;
    }
    const trunk = fiber(null,0,' C48 69 64 40 107 48 S164 82 213 62 S274 27 313 42 S365 82 412 62 S473 34 525 49',1.55);
    // The branches share an exact attachment point with the parent strand.
    function branch(parent, fraction, curve, weight) {
      const i = Math.round(fraction*(parent.length-1));
      const b = fiber(parent,i,curve,weight,1);
      nodes.push({...parent[i],size:weight*2.1});
      return b;
    }
    branch(trunk,.205,' C142 45 144 20 181 25 S220 38 253 5',1.1);
    branch(trunk,.205,' C141 56 124 84 177 88 S214 78 248 103',.88);
    branch(trunk,.396,' C231 65 247 91 277 82 S308 56 352 62',1.05);
    branch(trunk,.396,' C243 42 216 14 268 15 S328 29 349 2',.78);
    branch(trunk,.595,' C347 52 361 23 390 29 S445 42 469 8',1.08);
    branch(trunk,.595,' C351 58 315 86 374 91 S413 80 454 104',.87);
    branch(trunk,.78,' C455 52 464 87 529 78',1);
    branch(trunk,.78,' C447 50 411 11 495 21',.68);
    branch(trunk,.09,' C76 44 44 24 119 15',.7);
    branch(trunk,.125,' C96 52 79 95 150 102',.72);

    // Finer dendrites split and taper instead of ending in a regular node grid.
    for (const {points,weight,depth} of fibers.slice()) {
      const count = depth ? 4 : 15;
      for (let k=0; k<count; k++) {
        const i = Math.floor((k+.25+random()*.5)/count*(points.length-1));
        const a = points[i];
        const dir = k%2 ? 1 : -1;
        const dx = (18+random()*42)*(random()<.25 ? -1 : 1);
        const dy = dir*Math.min(11+random()*24,dir>0 ? 111-a.y : a.y-1);
        const b = fiber(points,i,` c${dx*.52} ${dy*.1} ${dx*.22} ${dy*.93} ${dx} ${dy}`,weight*.52,2);
        if (k%2===0) nodes.push({...a,size:.65+random()*.55});
        if (random()<.72) {
          fiber(b,Math.floor(b.length*.55),` c${dx*.23} ${dy*.26} ${dx*.36} ${-dy*.2} ${dx*.72} ${-dy*.18}`,.38,3);
        }
      }
    }
    ink.strokeStyle = tint;
    function segment(c,a,b,w) {
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(a.x,a.y);
      c.lineTo(b.x,b.y);
      c.stroke();
    }
    for (const {points,weight,depth} of fibers) {
      for (let i=1;i<points.length;i++) {
        const a=points[i-1], b=points[i];
        const taper=depth ? 1-i/points.length : 1;
        ink.globalAlpha=.085*taper;
        segment(ink,a,b,weight*5);
        ink.globalAlpha=(depth>1 ? .54 : .78)*Math.sqrt(taper);
        segment(ink,a,b,weight*(.4+.6*taper));
      }
    }
    // Bake the diffuse light once so the fine filaments stay crisp in motion.
    const aura = document.createElement('canvas');
    aura.width = layer.width;
    aura.height = layer.height;
    const blur = aura.getContext('2d');
    blur.filter = 'blur(7px)';
    blur.drawImage(layer,0,0);
    const fade = g.createLinearGradient(0,0,520,0);
    fade.addColorStop(0,'transparent');
    fade.addColorStop(.16,'white');
    fade.addColorStop(.84,'white');
    fade.addColorStop(1,'transparent');
    const wave = (d,t) => (.5+.5*Math.cos(tau*(d/222-t/6.2)))**12;
    return seconds => {
      if (!visible && enabled) return;
      g.clearRect(0,0,520,112);
      g.globalCompositeOperation='source-over';
      g.globalAlpha=.75+.18*Math.sin(seconds*1.2);
      g.drawImage(aura,0,0,520,112);
      g.globalAlpha=.70+.12*Math.sin(seconds*1.2);
      g.drawImage(layer,0,0,520,112);
      g.globalCompositeOperation='lighter';
      g.strokeStyle='#89ccff';
      for (const {points,weight,depth} of fibers) {
        for (let i=1;i<points.length;i++) {
          const a=points[i-1], b=points[i];
          const light=wave(a.d,seconds)*(depth ? 1-i/points.length : 1);
          if (light<.016) continue;
          g.globalAlpha=.085*light;
          segment(g,a,b,weight*4.5);
          g.globalAlpha=.68*light;
          segment(g,a,b,weight*1.1);
        }
      }
      for (const {x,y,d,size} of nodes) {
        const light=wave(d,seconds);
        const breath=.5+.5*Math.sin(seconds*1.48+d*.065);
        const r=size*(5.4+breath*2.3+light*3.8);
        g.globalAlpha=.36+.32*breath+.32*light;
        g.drawImage(x<266 ? blue : violet,x-r,y-r,2*r,2*r);
      }
      g.globalAlpha=1;
      g.globalCompositeOperation='destination-in';
      g.fillStyle=fade;
      g.fillRect(0,0,520,112);
    };
  }
  const drawNetwork = networkAnimation(document.querySelector('.home-network'));

  const stars = Array.from({ length: 320 }, () => ({
    u: Math.random(), v: Math.random(), depth: Math.random() ** 2,
    phase: Math.random() * tau, speed: 0.8 + Math.random() * 2.2,
    light: Math.random() < 0.28 ? violet : blue
  }));

  function drawStars() {
    const count = Math.min(stars.length, Math.ceil(width * height / 4800));
    for (let i = 0; i < count; i++) {
      const { u, v, depth, phase, speed, light } = stars[i];
      const glow = 0.5 + 0.5 * Math.sin(phase + time * speed);
      const size = 4 + depth * (6 + 7 * glow);
      const px = u * (width + 30) - 15 + x * depth;
      const py = v * (height + 30) - 15 + y * depth;
      ctx.globalAlpha = (0.25 + 0.75 * glow) * (0.56 + 0.44 * depth);
      ctx.drawImage(light, px - size / 2, py - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  // The same coordinate system drives both the orbital lines and their lights.
  function orbit(radius, angle, direction, light) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, tau);
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = 'rgba(151,197,255,.2)';
    ctx.stroke();
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(1, direction);
    const tail = ctx.createLinearGradient(0, -radius * 0.34, 0, 0);
    tail.addColorStop(0, 'rgba(104,172,255,0)');
    tail.addColorStop(1, 'rgba(143,222,255,.94)');
    ctx.beginPath();
    ctx.arc(0, 0, radius, -0.35, 0);
    ctx.strokeStyle = tail;
    ctx.lineWidth = 1.45;
    ctx.stroke();
    ctx.drawImage(light, radius - 14, -14, 28, 28);
    ctx.restore();
  }

  function drawOrbits() {
    const radius = Math.min(width * 0.34, height * 0.34);
    ctx.save();
    ctx.translate(width * 0.79 + x * 0.24, height * 0.2 + y * 0.24);
    ctx.scale(1, 0.9);
    orbit(radius, 2.14 + time * 0.13, 1, blue);
    orbit(radius * 0.72, 0.38 - time * 0.18, -1, violet);
    orbit(radius * 0.47, 3 + time * 0.23, 1, blue);
    ctx.restore();
  }

  function drawMeteor() {
    const progress = (time % 5.8) / 1.45;
    if (progress > 1) return;
    const pass = Math.floor(time / 5.8);
    const length = Math.min(154, width * 0.2);
    ctx.save();
    ctx.translate(width * (0.48 + 0.31 * Math.sin(pass * 2.4)),
      height * (0.465 + 0.23 * Math.sin(pass * 1.7)));
    ctx.rotate(-0.4 - 0.14 * Math.sin(pass));
    ctx.translate((0.5 - progress) * length * 3.5, 0);
    ctx.globalAlpha = Math.sin(progress * Math.PI) ** 2;
    const trail = ctx.createLinearGradient(0, 0, length, 0);
    trail.addColorStop(0, '#dffbff');
    trail.addColorStop(0.24, 'rgba(100,194,255,.7)');
    trail.addColorStop(1, 'rgba(155,127,255,0)');
    ctx.strokeStyle = trail;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.lineWidth = 5;
    ctx.globalAlpha *= 0.14;
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.globalAlpha /= 0.14;
    ctx.stroke();
    ctx.drawImage(blue, -15, -15, 30, 30);
    ctx.restore();
  }

  // Bake the small, detailed surfaces at high resolution. Only the transforms,
  // light levels and particle positions change while the scene is running.
  function sprite(w, h, draw) {
    const layer = document.createElement('canvas');
    layer.width = w * 3;
    layer.height = h * 3;
    const g = layer.getContext('2d');
    g.scale(3, 3);
    const facet = (color, path) => {
      g.fillStyle = color;
      g.fill(new Path2D(path));
    };
    draw(g, facet);
    return layer;
  }

  // Build the bands and shadows once. Split each ring at the equator so
  // the front arc passes over the planet and the far arc passes behind it.
  const giant = sprite(210, 110, g => {
    g.translate(105, 55);
    g.rotate(-.34);
    const rim = g.createRadialGradient(0, 0, 30, 0, 0, 53);
    rim.addColorStop(0, '#7ccaff78');
    rim.addColorStop(.34, '#4a8fff32');
    rim.addColorStop(1, '#635aff00');
    g.fillStyle = rim;
    g.fillRect(-54, -54, 108, 108);
    function rings(start) {
      const ice = g.createLinearGradient(-92, 0, 92, 0);
      ice.addColorStop(0, '#779fd9');
      ice.addColorStop(.23, '#d5e8ff');
      ice.addColorStop(.52, '#87acf0');
      ice.addColorStop(.72, '#495482');
      ice.addColorStop(1, '#9996e6');
      g.strokeStyle = ice;
      for (let k=0; k<100; k++) {
        const r = 43 + k*.5;
        if ((k > 57 && k < 63) || (k > 84 && k < 90)) continue;
        g.lineWidth = .5 + .3 * Math.cos(k*1.36);
        g.globalAlpha = .28 + .24 * Math.cos(k*.71) + (k > 20 && k < 58 ? .24 : .06);
        g.beginPath();
        g.ellipse(0, 0, r, r*.23, 0, start, start+Math.PI);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    rings(Math.PI);
    g.save();
    g.beginPath();
    g.arc(0, 0, 35, 0, tau);
    g.clip();
    const atmosphere = g.createLinearGradient(0,-35,0,35);
    ['#acd6fb','#6688c8','#a3b4e8','#717cc2','#a692ca','#4b528c','#696db0'].forEach(
      (color,i) => atmosphere.addColorStop(i/6,color));
    g.fillStyle = atmosphere;
    g.fillRect(-36,-36,72,72);
    for (let i=-38; i<38; i+=.58) {
      g.strokeStyle = i%3 > 1 ? '#a6eeff45' : '#222e5a55';
      g.lineWidth = .72 + .3*Math.sin(i*9);
      g.beginPath();
      g.moveTo(-36,i);
      g.quadraticCurveTo(5,i+11+1.3*Math.sin(i*.6),36,i);
      g.stroke();
    }
    const shade = g.createRadialGradient(-26,-20,5,-23,-13,53);
    shade.addColorStop(0, '#aff1ff62');
    shade.addColorStop(.29, '#35488354');
    shade.addColorStop(.63, '#0d1639d7');
    shade.addColorStop(1, '#020c26');
    g.fillStyle = shade;
    g.fillRect(-36,-36,72,72);
    g.lineWidth = 5;
    g.strokeStyle = '#050e2e66';
    g.beginPath();
    g.ellipse(0, 4, 56, 12, 0, 0, Math.PI);
    g.stroke();
    g.strokeStyle = '#c0efff';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(0, 0, 35, 2.91, 5.13);
    g.stroke();
    g.restore();
    rings(0);
  });

  // Terrain is independent of the far sky. Its sunrise follows the limb as
  // the viewpoint moves, including on touch devices when the reader scrolls.
  const horizon = new Image();
  horizon.src = new URL('../../images/orbit-horizon.webp', document.currentScript.src).href;
  horizon.onload = () => { if (width && height && !enabled) paint(); };
  let dolly = 0;
  const sun = sprite(160,160,g=>{
    const light = g.createRadialGradient(80,80,0,80,80,80);
    for (const [offset,color] of [[0,'#fff'],[.047,'#fffde9'],[.095,'#fff0ceec'],[.19,'#ffae83a0'],[.39,'#ff826533'],[.69,'#e484770e'],[1,'#ff958100']]) light.addColorStop(offset,color);
    g.fillStyle=light;
    g.fillRect(0,0,160,160);
  });

  function drawHorizon() {
    if (!horizon.naturalWidth) return;
    const small = width < 730;
    const radius = Math.min(640, Math.max(200,width*.31)) * (1+.032*Math.sin(time*.085));
    const angle = (small ? -1.10 : -1.19) + .035*Math.sin(time*.095);
    const cx = -radius*(small ? .23 : .19) + x*1.18 + radius*.035*Math.sin(time*.12);
    const cy = (hero ? lane : Math.min(height*.5,390)) + radius*(small ? .84 : .88) + y*.67 - dolly*26;
    const edge = radius*1090/925;
    const light = .74+.24*Math.sin(time*.21);
    ctx.save();
    ctx.globalAlpha = 1 - dolly*.48;
    ctx.translate(cx,cy);
    ctx.rotate(.047*Math.sin(time*.068));
    ctx.drawImage(horizon,-edge,-edge,edge*2,edge*2);
    const distance = radius-4+6*light;
    ctx.translate(distance*Math.cos(angle),distance*Math.sin(angle));
    ctx.rotate(-.047*Math.sin(time*.068));
    ctx.globalCompositeOperation = 'lighter';
    const size = small ? 92 : Math.min(234,radius*.54);
    ctx.globalAlpha = light * (1-dolly*.82);
    ctx.drawImage(sun,-size/2,-size/2,size,size);
    ctx.drawImage(blue,-size*.85,-size*.038,size*1.7,size*.076);
    ctx.drawImage(sun,-size*.27,-size*.048,size*.54,size*.096);
    ctx.globalAlpha = .18*light;
    ctx.drawImage(violet,size*.35,0,size*.33,size*.33);
    ctx.restore();
  }

  // Small height fields give the passing rocks irregular silhouettes,
  // shadowed craters and ridges lit from the direction of the galaxy.
  function rubble(seed) {
    const n=112;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const terrain=new Float32Array(n*n);
    const tex=document.createElement('canvas');
    tex.width=tex.height=n;
    const g=tex.getContext('2d'), img=g.createImageData(n,n);
    const pits=Array.from({length:13},()=>[random()*1.5-.75,random()*1.5-.75,.05+random()*.21]);
    const phase=random()*tau;
    for(let i=0;i<n*n;i++){
      const u=(i%n-56)/54,v=(Math.floor(i/n)-56)/(35+5*Math.sin(phase));
      const a=Math.atan2(v,u);
      const rim=.78+.09*Math.sin(3*a+phase)+.052*Math.cos(7*a)+.028*Math.sin(17*a+phase)+random()*.025;
      const d=rim*rim-u*u-v*v;
      if(d<=0) continue;
      let h=Math.sqrt(d)+.044*Math.cos(21*u+8*v)*Math.sin(13*v)+.06*random();
      for(const [x,y,r] of pits) {
        const q=((u-x)**2+(v-y)**2)/(r*r);
        if(q<1.4) h+=r*(.18*Math.exp(-20*(q-.86)**2)-.65*Math.max(0,1-q));
      }
      terrain[i]=Math.max(.001,h);
    }
    for(let i=n;i<n*n-n;i++){
      if(!terrain[i]) continue;
      const dx=(terrain[i-1]-terrain[i+1])*16,dy=(terrain[i-n]-terrain[i+n])*16;
      const shine=clamp((-.86*dx-.5*dy-.12)/Math.hypot(dx,dy,1));
      const v=shine**1.4*clamp(1.4-terrain[i]*1.43);
      img.data.set([8+165*v,13+185*v,27+219*v,255],i*4);
    }
    g.putImageData(img,0,0);
    return tex;
  }
  const debris = [37,251,509,97].map(rubble);
  function flyThrough() {
    const small=width<730;
    const span=small?20:38;
    ctx.save();
    for(let i=0;i<span;i++) {
      // Perspective divide: close fragments accelerate toward the frame edges.
      const progress=(i*.618034+time*(.012+.002*(i%4)))%1;
      const z=2.9-2.48*progress;
      const side=i%2?1:-1;
      const u=(.53+side*.37/z);
      const v=(.48+Math.sin(i*14.97+.28)*.33/z);
      const px=width*u + 2*x/z;
      const py=height*v + (y*2-35*dolly)/z;
      const size=(small ? .62 : 1)*(i%5===0?57:8+(i*7)%22)/z;
      if(px < -size || px>width+size || py < -size || py>height+size) continue;
      ctx.save();
      ctx.translate(px,py);
      ctx.scale(side,1);
      ctx.rotate(.55*Math.sin(i+time*.22));
      ctx.globalAlpha=clamp(progress*4)*(.87-.17*z);
      ctx.drawImage(debris[i%4],-size/2,-size/2,size,size);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPlanet() {
    const compact = width < 730;
    const size = hero ? (compact ? 80 : 136) : Math.min(206, width*.24);
    const px = width * (compact ? .8 : .845) + x * .45 + size*.07*Math.sin(time*.13);
    const altitude = hero ? lane + (compact ? -1 : 4) : cv && !compact ? lane - 36 : height*.64;
    const py = altitude + y*.38 + 3*Math.cos(time*.16);
    const moon = time*.23;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(size/210, size/210);
    ctx.globalAlpha = .85;
    ctx.drawImage(giant, -105, -55, 210, 110);
    ctx.rotate(-.34);
    if (Math.sin(moon)>0 || Math.abs(Math.cos(moon))>.3) {
      ctx.translate(109*Math.cos(moon),32*Math.sin(moon));
      const phase = ctx.createRadialGradient(-2,-3,0,0,0,5);
      phase.addColorStop(0,'#e7faff');
      phase.addColorStop(1,'#223254');
      ctx.fillStyle = phase;
      ctx.beginPath();
      ctx.arc(0,0,5,0,tau);
      ctx.fill();
    }
    ctx.restore();
  }

  const cruiser = sprite(128, 44, (g, facet) => {
    const alloy = g.createLinearGradient(0, 10, -1, 30);
    ['#f5f3ff', '#bacde5', '#809ab8', '#495a7d', '#1f3050'].forEach(
      (color, i) => alloy.addColorStop(i / 4, color));
    // Far stabilizer, exposed keel, recessed drive bay.
    facet('#1d2d50', 'M11 18 L28 12 20 3 44 5 77 18Z');
    facet('#8093b3', 'M11 4 L20 1 51 5 36 8 12 6Z');
    facet('#d1dfed', 'M11 4 L20 1 51 5 22 3Z');
    facet('#101931', 'M1 16 L25 12 91 15 125 20 110 27 79 31 61 36 18 36 4 24Z');
    facet('#263d62', 'M2 17 L39 13 25 23 1 22Z M15 30 L46 22 84 26 64 32 15 36Z');
    facet('#6e8daa', 'M0 15 L22 12 35 13 13 16 1 17Z M14 30 L37 26 30 29 15 32Z');
    // Silver upper shell and segmented bow armor.
    facet(alloy, 'M9 16 L50 9 Q91 6 121 15 L127 18 124 22 109 26 87 28 66 24 26 27Z');
    facet('#c1d1e4', 'M9 16 L49 9 Q90 6 121 15 L98 12 53 11 27 16Z');
    facet('#eef6ff', 'M65 9 Q90 7 121 15 L91 11Z');
    facet('#d7e5f4', 'M98 12 L121 15 126 18 111 16Z M108 20 L126 18 122 21 103 24Z');
    facet('#2e3f60', 'M82 18 L108 21 123 21 115 24 91 25Z');
    facet('#526585', 'M93 12 L100 20 118 17 126 18 103 22Z M79 12 L86 19 80 23 84 19Z');
    facet('#0d1f3b', 'M16 22 L58 16 82 18 66 22 45 22 39 25 21 27Z');
    facet('#344c72', 'M23 18 L54 12 72 12 52 14Z M26 24 L47 20 39 23Z');
    facet('#172b48', 'M54 15 L66 10 79 11 85 15 77 17Z');
    facet('#5392be', 'M56 14 L68 10 76 11 80 14 72 13Z');
    facet('#d9f7ff', 'M61 12 L68 10 76 11 68 11Z');
    facet('#375578', 'M16 16 L38 12 29 17 10 19Z M50 9 L42 15 40 13Z');
    facet('#99bada', 'M28 17 L56 13 40 18Z M47 28 L76 22 67 26Z');
    // Near nacelle and swept wing, with a narrow illuminated seam.
    facet('#101c36', 'M15 30 L27 27 53 24 68 28 53 36 24 36 15 35Z');
    facet(alloy, 'M16 30 L37 24 65 21 77 23 52 28 25 32Z');
    facet('#94aecb', 'M18 30 L38 24 65 21 39 25Z');
    facet('#273b5e', 'M52 27 L71 26 51 41 31 39Z');
    facet('#7290ac', 'M31 39 L47 34 79 36 48 41Z');
    facet('#b3c6d8', 'M31 39 L47 34 79 36 49 36Z');
    facet('#152846', 'M32 39 L46 39 79 36 62 42 38 42Z');
    facet('#8bdeff', 'M46 20 L65 18 58 20Z M90 25 L108 23 98 25Z');
    for (let i = 0; i < 5; i++) {
      g.fillStyle = '#b8e8ff';
      g.fillRect(76 + 3 * i, 23 - i * 0.3, 1.3, 0.7);
    }
  });

  const plume = sprite(115, 26, (g, facet) => {
    const vapor = g.createLinearGradient(0, 0, 105, 0);
    vapor.addColorStop(0, '#4577ff00');
    vapor.addColorStop(0.65, '#428fff75');
    vapor.addColorStop(0.93, '#58c6ff');
    vapor.addColorStop(1, '#f3ffff');
    g.filter = 'blur(6px)';
    facet(vapor, 'M0 13 L103 10 105 13 103 16Z');
    g.filter = 'none';
    facet(vapor, 'M22 13 L103 11.5 105 13 103 14.5Z');
    g.drawImage(blue, 92, 0, 24, 26);
  });

  const hero = document.querySelector('.page--home .hero');
  const cv = document.querySelector('.page--cv');
  const main = document.getElementById('main');
  const footer = document.querySelector('.page__footer');
  let lane, transit;
  function fitScene() {
    // Route the ships through an open band instead of behind an opaque card.
    if (hero) {
      const bottom = hero.getBoundingClientRect().bottom + window.scrollY;
      lane = Math.min(height * 0.86, bottom + (width < 730 ? 20 : 29));
    } else if (main) {
      const top = main.getBoundingClientRect().top + window.scrollY;
      const bottom = Math.max(...Array.from(main.children, el => el.getBoundingClientRect().bottom)) + window.scrollY;
      const end = Math.min(height, footer ? footer.getBoundingClientRect().top + window.scrollY : height);
      lane = end - bottom > 52 ? (bottom + end) / 2 : (52 + top) / 2;
    } else {
      lane = 68;
    }
    transit = width < 730 ? 31 : 46;
  }

  function flightX(seconds, origin, duration) {
    const span = width + 250;
    return (origin * width + 100 + seconds * span / duration) % span - 100;
  }

  function ship(origin, altitude, duration, size, opacity, direction) {
    const px = flightX(time, origin, duration);
    const bend = (px - origin * width) / (size * 0.64);
    const py = altitude - size * 0.087 * Math.sin(bend);
    ctx.save();
    ctx.translate((direction > 0 ? px : width - px) + x*.88, py+y*.58);
    ctx.scale(direction * size / 128, size / 128);
    ctx.rotate(-0.135 * Math.cos(bend));
    ctx.globalAlpha = opacity;
    ctx.drawImage(cruiser, -64, -22, 128, 44);
    const thrust = 0.96 + 0.04 * Math.sin(5 * time + duration);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = opacity * (.22 + .78 * Math.max(0,Math.cos(3*time + duration)) ** 12);
    ctx.drawImage(blue, -2, -16, 22, 17);
    ctx.drawImage(violet, -45, 10, 17, 14);
    ctx.globalAlpha = opacity;
    ctx.scale(thrust, 1);
    ctx.drawImage(plume, -63 / thrust - 104, -17, 115, 26);
    ctx.drawImage(plume, -49 / thrust - 104, -2, 115, 26);
    ctx.restore();
  }

  function drawShips() {
    if (width > 730 && lane > 130) ship(0.13, 65, 84, 42, 0.6, -1);
    ship(0.72, lane - 12, 76, width > 730 ? 34 : 24, 0.55, 1);
    ship(0.32, lane, transit, Math.min(110, Math.max(65, width * 0.087)), 1, 1);
  }

  const rock = sprite(30, 30, (g, facet) => {
    facet('#3c435a', 'M2 10 L9 2 19 1 27 8 29 17 23 26 11 29 1 20Z');
    facet('#b4b6cd', 'M2 10 L9 2 19 1 27 8 18 6 9 12Z');
    facet('#7c7e93', 'M2 10 L9 12 10 23 1 20Z M18 6 L27 8 22 18 15 13Z');
    facet('#1b2136', 'M9 12 L15 13 22 18 10 23Z M10 23 L29 17 23 26 11 29Z');
    facet('#ccd5ec', 'M9 12 L18 6 15 13Z');
  });
  const ember = flare('255,163,90');
  const cloud = sprite(150, 150, g => {
    const fire = g.createRadialGradient(75, 75, 0, 75, 75, 75);
    fire.addColorStop(0, '#ffffff');
    fire.addColorStop(0.09, '#fff5d6');
    fire.addColorStop(0.19, '#ffbf6bbd');
    fire.addColorStop(0.43, '#fc7c5c57');
    fire.addColorStop(1, '#c274fc00');
    g.fillStyle = fire;
    g.fillRect(0, 0, 150, 150);
  });

  // All event times are in simulation seconds, so pausing never skips a blast.
  function collision(at) {
    // Pick the impact point just before the approach, using the current scroll position.
    // Reject overlaps with text, the cruiser and the previous flash, but keep a
    // best candidate on narrow windows where there is little clear sky.
    const obstacles = Array.from(document.querySelectorAll(
      '.hero, .home-card, .home-feature, .home-about, .archive__item, .sidebar, .page__content > p, .page__content > ul, .page__title, .page__footer, .masthead, .home-section__title'
    ), el => el.getBoundingClientRect()).filter(r => r.bottom > 0 && r.top < height);
    const shipX = flightX(at, 0.32, transit);
    let u, v, best = -Infinity;
    for (let i = 0; i < 84; i++) {
      const x = width * (0.035 + 0.93 * Math.random());
      const y = Math.min(height * 0.24, 60) + Math.random() * (height * 0.93 - Math.min(height * 0.24, 60));
      let score = Math.min(45, Math.hypot(x - shipX, y - lane) - 75);
      for (const r of obstacles) {
        score = Math.min(score, Math.max(r.left - x, x - r.right, r.top - y, y - r.bottom));
      }
      if (event && Math.hypot(x / width - event.u, y / height - event.v) < 0.29) score -= 80;
      if (score > best) {
        best = score;
        u = x / width;
        v = y / height;
      }
      if (score > Math.min(width * 0.029, 19)) break;
    }
    const accent = Math.random() < 0.5 ? violet : blue;
    const particles = Array.from({ length: 67 }, (_, i) => ({
      angle: Math.random() * tau,
      speed: 20 + Math.random() * 85,
      life: 0.65 + Math.random() * 1.6,
      size: 4 + Math.random() * 8,
      material: i % 6 === 0 ? rock : (i % 3 ? ember : accent)
    }));
    return { at, u, v, particles, tilt: Math.random() * Math.PI, scale: 0.78 + Math.random() * 0.44 };
  }

  function incoming(distance, radius, spin) {
    ctx.save();
    ctx.translate(-distance - radius * 0.8, 0);
    ctx.scale(radius, radius);
    ctx.drawImage(plume, -6, -0.85, 6, 1.7);
    ctx.rotate(spin);
    ctx.drawImage(rock, -1, -1, 2, 2);
    ctx.restore();
  }

  function burst(age, particles) {
    const heat = Math.min(1, age * 5) * (1 - clamp(age / 1.2));
    const spread = 1 - Math.exp(-age * 1.6);
    ctx.globalAlpha = heat;
    ctx.drawImage(cloud, -75, -75, 150, 150);
    ctx.drawImage(ember, -26, -26, 52, 52);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.rotate(-event.tilt);
    ctx.globalAlpha = heat * Math.exp(-age * 1.6);
    ctx.drawImage(blue, -136, -9, 272, 18);
    ctx.drawImage(cloud, -40, -40, 80, 80);
    ctx.restore();
    ctx.globalAlpha = 0.75 * Math.min(age * 7, 1) * (1 - clamp(age / 1.7));
    ctx.strokeStyle = '#a5e2ff';
    ctx.lineWidth = 2.5 - spread * 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 106 * spread, 29 * spread, 0, 0, tau);
    ctx.stroke();
    ctx.globalAlpha *= 0.5;
    ctx.lineWidth *= 0.55;
    ctx.strokeStyle = '#ffc19a';
    ctx.beginPath();
    ctx.arc(0, 0, 59 * spread, 0, tau);
    ctx.stroke();
    for (const { angle, speed, life, size, material } of particles) {
      if (age >= life) continue;
      const distance = speed * spread;
      const fade = 1 - age / life;
      ctx.globalAlpha = fade;
      ctx.save();
      ctx.rotate(angle);
      if (material === rock) {
        ctx.translate(distance, 0);
        ctx.rotate(angle + age * 5);
        ctx.drawImage(rock, -size / 3, -size / 3, size * 2 / 3, size * 2 / 3);
      } else {
        const trail = size * (1.3 + 1.1 * fade);
        ctx.drawImage(material, distance - trail, -size / 2, trail * 1.45, size);
        ctx.fillStyle = '#fff5df';
        ctx.fillRect(distance - size * fade * 0.38, -0.45, size * fade * 0.38, 0.9);
      }
      ctx.restore();
    }
  }

  let event, nextImpact = 4.5 + Math.random() * 2;
  function drawCollision() {
    if (time < nextImpact - 2.1) return;
    if (!event || event.at !== nextImpact) event = collision(nextImpact);
    const age = time - event.at;
    if (age > 2.25) {
      nextImpact = event.at + 14 + Math.random() * 14;
      return;
    }
    if (age < -2.1) return;
    ctx.save();
    ctx.translate(width * event.u, height * event.v);
    ctx.rotate(event.tilt);
    const size = event.scale * Math.min(1, width / 525);
    ctx.scale(size, size);
    if (age < 0) {
      ctx.globalAlpha = clamp((age + 2.1) * 2.5);
      incoming(-age * 91, 8, age * 1.8);
      ctx.rotate(Math.PI);
      incoming(-age * 128, 5, -age * 2.4);
    } else burst(age, event.particles);
    ctx.restore();
  }

  function paint() {
    ctx.clearRect(0, 0, width, height);
    drawStars();
    drawOrbits();
    drawHorizon();
    // Shade the near limb below the main action, preserving text contrast.
    const shadow = ctx.createLinearGradient(0, height*.45, 0, height);
    shadow.addColorStop(0,'#060d1e00');
    shadow.addColorStop(1,'#060d1e9e');
    ctx.fillStyle=shadow;
    ctx.fillRect(0,height*.45,width,height*.55);
    drawPlanet();
    drawMeteor();
    drawCollision();
    drawShips();
    flyThrough();
    if (drawNetwork) drawNetwork(time);
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 32) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    time += dt;
    dolly += (Math.tanh(window.scrollY/550)-dolly)*(1-Math.exp(-dt*3));
    x += (targetX - x) * (1 - Math.exp(-dt * 4));
    y += (targetY - y) * (1 - Math.exp(-dt * 4));
    canvas.parentElement.style.setProperty('--camera-x', (x*.19).toFixed(2)+'px');
    canvas.parentElement.style.setProperty('--camera-y', (y*.19-dolly*6).toFixed(2)+'px');
    paint();
  }

  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (enabled && !document.hidden && width && height) frame = requestAnimationFrame(tick);
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4800000 / (w * h)));
    if (width === w && height === h && scale === ratio) {
      fitScene();
      if (!enabled && width && height) paint();
      return;
    }
    width = w;
    height = h;
    scale = ratio;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    fitScene();
    if (width && height) paint();
    sync();
  }

  window.addEventListener('pointermove', event => {
    if (!enabled || event.pointerType === 'touch' || !width || !height) return;
    targetX = -32 * (clamp(event.clientX / width) - 0.5);
    targetY = -26 * (clamp(event.clientY / height) - 0.5);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  document.addEventListener('visibilitychange', sync);
  // Keep body copy readable when the bright galactic core slides behind it.
  function dimOnScroll() {
    canvas.parentElement.classList.toggle('dimmed', window.scrollY > 100);
  }
  window.addEventListener('scroll', dimOnScroll, { passive: true });
  dimOnScroll();
  const control = document.querySelector('.orbit-motion');
  const pauseKey = 'orbit-paused';
  let paused = false;
  function setMotion(playing) {
    enabled = playing;
    document.body.style.setProperty('--motion', enabled ? 'running' : 'paused');
    if (control) {
      control.hidden = false;
      control.toggleAttribute('data-paused', !enabled);
      control.title = enabled ? 'Pause animation' : 'Play animation';
      control.setAttribute('aria-label', control.title);
    }
    sync();
  }
  if (control) {
    control.addEventListener('click', () => {
      paused = enabled;
      setMotion(!paused);
      try {
        if (paused) sessionStorage.setItem(pauseKey, '1');
        else sessionStorage.removeItem(pauseKey);
      } catch { /* Keep the control functional with storage blocked. */ }
    });
  }
  function preferenceChanged() {
    setMotion(!reduced.matches && !paused);
  }
  function readPreference() {
    try {
      paused = sessionStorage.getItem(pauseKey) === '1';
    } catch { /* Keep this page's choice. */ }
    preferenceChanged();
  }
  if (reduced.addEventListener) reduced.addEventListener('change', preferenceChanged);
  else reduced.addListener(preferenceChanged);
  window.addEventListener('pageshow', e => { if (e.persisted) readPreference(); });
  readPreference();
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    if (hero) observer.observe(hero);
  }
  if (document.fonts) document.fonts.ready.then(resize);
  resize();
})();
