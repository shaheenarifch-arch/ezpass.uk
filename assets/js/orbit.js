/* EasyPass home: spin the real Earth, ride the pass train, collect stamps.
   Earth images: NASA Black Marble and Blue Marble. City data is read from the pass cards further down the page. */
{
  const $ = s => document.querySelector(s), hero = $(".orbit"), gl = $("#earth"), over = $("#beams"), track = $("#track"), train = $(".train"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const AT = {usa:[40.71,-74.01],par:[48.86,2.35],lon:[51.51,-.13],rom:[41.9,12.5],bcn:[41.39,2.17],dxb:[25.2,55.27],ath:[37.98,23.73],flr:[43.77,11.26],vce:[45.44,12.33],yrk:[53.96,-1.08]};
  const HUE = {usa:"#ff6b6b",par:"#ff7eb6",lon:"#ff5b3a",rom:"#4aa8ff",bcn:"#1fc9b7",dxb:"#c86bff",ath:"#7fe0d2",flr:"#ff8a3c",vce:"#35d49a",yrk:"#9db4ff"};
  // The USA has no Turbopass, so its car opens our US site, Ticktes.online.
  const USA = {id:"usa", n:"USA", d:"New York, Boston, Orlando, Chicago, Las Vegas & Los Angeles", p:"6 US city guides", buy:"https://ticktes.online/", cta:"See US city tickets", guide:"https://ticktes.online/new-york", note:"Opens Ticktes.online, our US tickets site.", img:"https://images.unsplash.com/photo-1485871981521-5b1fd3805eee?w=800&h=560&fit=crop&q=72&auto=format", alt:"The Empire State Building and the New York skyline at sunset", lat:AT.usa[0], lon:AT.usa[1]};
  const C = Object.keys(AT).map(id => { if (id === "usa") return USA; const el = document.getElementById("pass-" + id), q = s => el.querySelector(s); return {id, n:q("h3").textContent, d:q(".city-name p").textContent, p:q(".price").textContent, buy:q(".btn-grad").href, guide:q(".city-guide").href, img:q("img").src, alt:q("img").alt, lat:AT[id][0], lon:AT[id][1]}; });
  let W = 0, H = 0, small = false, E = {x:0,y:0,r:0}, lon = 20, lat = 34, sel = null, tw = null, vel = 0, hold = null, got = [];
  try { got = JSON.parse(localStorage.getItem("easypass-stamps") || "[]").filter(x => AT[x]); } catch (e) {}

  /* ---------- Earth ---------- */
  // "still" = this device draws WebGL in software or too slowly: the Earth then only redraws when it is spun or dragged.
  // Help: https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/getContext#failifmajorperformancecaveat
  const fast = gl.getContext("webgl2", {alpha:false, antialias:false, failIfMajorPerformanceCaveat:true}), g = fast || gl.getContext("webgl2", {alpha:false, antialias:false}); let U = null, ready = 0, still = calm || !fast, dirty = true, probed = still, drawn = 0;
  if (g) {
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; };
    const P = g.createProgram();
    g.attachShader(P, sh(g.VERTEX_SHADER, "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}"));
    g.attachShader(P, sh(g.FRAGMENT_SHADER, `#version 300 es
precision highp float; uniform vec2 c; uniform float r,lon,lat,h,t; uniform sampler2D night,day; out vec4 o;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec2 px=vec2(gl_FragCoord.x,h-gl_FragCoord.y), d=(px-c)/r; d.y=-d.y; float l=length(d);
  vec3 sun=normalize(vec3(.86,.5,-.08)), col=vec3(.012,.008,.04);
  vec2 g=floor(px/3.); float s=hash(g); if(s>.9975) col+=vec3(.55,.62,.85)*(.35+.65*sin(t*1.3+s*9000.)*.5+.3)*smoothstep(.9975,1.,s);
  if(l<1.){
    vec3 n=vec3(d,sqrt(1.-l*l)); float cp=cos(lat),sp=sin(lat);
    vec3 w=vec3(n.x,n.y*cp+n.z*sp,-n.y*sp+n.z*cp);
    vec2 uv=vec2((lon+atan(w.x,w.z))/6.2831853+.5,.5-asin(clamp(w.y,-1.,1.))/3.1415927);
    vec3 a=textureLod(night,uv,0.).rgb,b=textureLod(day,uv,0.).rgb;
    float k=smoothstep(-.05,.42,dot(n,sun)); vec3 lit=max(a-vec3(.05,.12,.2),0.);
    vec3 nc=a*1.55+lit*vec3(3.4,2.5,1.9)+vec3(.0,.012,.05);
    col=mix(nc,b*1.25*(.35+.9*max(dot(n,sun),0.)),k);
    float f=pow(1.-n.z,3.2); col+=vec3(.22,.5,1.)*f*(.45+.9*smoothstep(-.4,.8,dot(n,sun)));
  }
  float rim=smoothstep(-.004,.004,l-1.); vec2 u=d/max(l,.001);
  col+=rim*vec3(.25,.55,1.)*exp(-(l-1.)*11.)*(.32+.75*smoothstep(-.5,1.,dot(u,normalize(sun.xy))));
  o=vec4(col,1);
}`));
    g.linkProgram(P);
    if (g.getProgramParameter(P, g.LINK_STATUS)) {
      g.useProgram(P); g.bindVertexArray(g.createVertexArray()); U = {}; for (const k of ["c","r","lon","lat","h","t","night","day"]) U[k] = g.getUniformLocation(P, k);
      ["night","day"].forEach((k, i) => { const tx = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, tx); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array([4,10,26]));
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.uniform1i(U[k], i);
        const im = new Image(); im.onload = () => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, tx); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); ready++; dirty = true; hero.classList.toggle("lit", ready > 0); if (calm) frame(0); }; im.src = innerWidth < 820 ? gl.dataset[k].replace(".webp", "-sm.webp") : gl.dataset[k]; });
    }
  }
  const ctx = over.getContext("2d"), rad = Math.PI / 180;
  const spot = c => { const a = (c.lon - lon) * rad, f = c.lat * rad, p = lat * rad, x = Math.cos(f) * Math.sin(a), y = Math.sin(f), z = Math.cos(f) * Math.cos(a); return [E.x + x * E.r, E.y - (y * Math.cos(p) - z * Math.sin(p)) * E.r, y * Math.sin(p) + z * Math.cos(p)]; };
  const beams = t => {
    const k = over.width / W; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, W, H);
    for (const c of C) {
      const [x, y, z] = spot(c); if (z < .1) continue; const on = c === sel, a = Math.min(1, (z - .1) * 4);
      ctx.globalAlpha = a; ctx.strokeStyle = HUE[c.id]; ctx.lineWidth = on ? 3 : 1.5; const pr = (on ? 9 : 5) + (calm ? 0 : Math.sin(t / 400 + c.lon) * (on ? 4 : 1.5));
      ctx.beginPath(); ctx.arc(x, y, pr, 0, 7); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, on ? 4 : 2.4, 0, 7); ctx.fill();
      if (on && hero.classList.contains("open")) { const b = pass.getBoundingClientRect(), o = hero.getBoundingClientRect(), l = b.left - o.left, tp = b.top - o.top; const gr = ctx.createLinearGradient(x, y, x, tp + b.height); gr.addColorStop(0, HUE[c.id] + "dd"); gr.addColorStop(1, HUE[c.id] + "10"); ctx.fillStyle = gr; ctx.globalAlpha = .75; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(l + 8, tp + b.height * .5); ctx.lineTo(l + b.width - 8, tp + b.height * .5); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  };

  /* ---------- The ride: bottom right to top left ---------- */
  let S = [], len = 0, pos = 0, slow = 1, want = 1, stopped = calm, cw = 0, gapc = 0;
  const cars = C.map((c, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "car"; b.style.setProperty("--h", HUE[c.id]); b.setAttribute("aria-label", c === USA ? "Show USA city tickets" : `Show the ${c.n} pass`); b.innerHTML = `<span class="shell"><img alt="${c.alt}" src="${c.img.replace("w=800&h=560", "w=300&h=210")}"><b></b></span><i></i><i></i>`; b.querySelector("b").textContent = c.n; b.onclick = () => fly(c); b.onfocus = () => { if (b.matches(":focus-visible")) want = 0; }; b.onblur = () => want = 1; train.append(b); return b; });
  train.addEventListener("pointerover", e => { if (e.pointerType === "mouse") want = .12; }); train.addEventListener("pointerout", () => want = 1);
  // N + 1 evenly spaced points along an "M C S" path. Same result as getPointAtLength, without hundreds of slow browser calls.
  const even = (d, N) => {
    const P = []; let c = [0, 0], h = c; const go = (a, b, e) => { for (let i = 1; i <= 120; i++) { const t = i / 120, u = 1 - t, f = k => u * u * u * c[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t * t * t * e[k]; P.push([f(0), f(1)]); } c = e; h = b; };
    for (const [, k, v] of d.matchAll(/([MCS])([^MCS]+)/g)) { const n = v.trim().split(/[ ,]+/).map(Number), q = i => [n[i], n[i + 1]]; if (k === "M") { c = h = q(0); P.push(c); } else if (k === "C") go(q(0), q(2), q(4)); else go([2 * c[0] - h[0], 2 * c[1] - h[1]], q(0), q(2)); }
    const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const all = L[L.length - 1], out = []; for (let i = 0, j = 1; i <= N; i++) { const s = all * i / N; while (j < L.length - 1 && L[j] < s) j++; const f = (s - L[j - 1]) / (L[j] - L[j - 1] || 1); out.push([P[j - 1][0] + (P[j][0] - P[j - 1][0]) * f, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * f, 0]); }
    return [out, all];
  };
  const lay = () => {
    W = hero.clientWidth; H = hero.clientHeight; small = W < 820;
    E = small ? {x:W * .5, y:Math.min(H * .3, 270), r:Math.min(W * .43, 210)} : {x:W * .73, y:H * .43, r:Math.min(H * .375, W * .27)};
    const dp = still ? 1 : Math.min(devicePixelRatio || 1, small ? 1.75 : 1.6); dirty = true; for (const c of [gl, over]) { c.width = W * dp; c.height = H * dp; }
    // On phones the ride finishes above the text; on wide screens it runs corner to corner.
    const top = small ? $(".words").offsetTop : H, R = small ? 50 : Math.min(H * .13, 112), T = small ? {x:W * .66, y:top - 34, sx:W * 1.2, sy:top - 6, ex:-W * .14, ey:120} : {x:W * .505, y:H * .6, sx:W * 1.06, sy:H * .95, ex:-W * .05, ey:H * .15};
    // K approximates a quarter circle; the loop is entered and left at its lowest point, travelling left.
    const K = R * .5523, y2 = T.y + (small ? 5 : 8), up = small ? .24 : .3, d = `M${T.sx} ${T.sy}C${T.sx - W * .2} ${T.sy} ${T.x + W * .2} ${T.y} ${T.x} ${T.y}`
      + `C${T.x - K} ${T.y} ${T.x - R} ${T.y - R + K} ${T.x - R} ${T.y - R}S${T.x - K} ${T.y - 2 * R} ${T.x} ${T.y - 2 * R}S${T.x + R} ${T.y - R - K} ${T.x + R} ${T.y - R}S${T.x + K} ${y2} ${T.x} ${y2}`
      + `C${T.x - W * .13} ${y2} ${T.x - W * .16} ${T.y - H * up} ${T.x - W * .29} ${T.y - H * up}S${T.ex + W * .14} ${T.ey} ${T.ex} ${T.ey}`;
    track.setAttribute("viewBox", `0 0 ${W} ${H}`); const p = track.querySelector(".r1"); p.setAttribute("d", d); const N = 700; [S, len] = even(d, N);
    for (let i = 0; i <= N; i++) { const a = S[Math.max(0, i - 2)], b = S[Math.min(N, i + 2)]; S[i][2] = Math.atan2(b[1] - a[1], b[0] - a[0]); }
    const off = small ? 7 : 11; let r2 = "", ties = ""; S.forEach(([x, y, a], i) => { const nx = -Math.sin(a) * -off, ny = Math.cos(a) * -off; r2 += (i ? "L" : "M") + (x + nx).toFixed(1) + " " + (y + ny).toFixed(1); if (i % 6 === 0) ties += `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`; });
    track.querySelector(".r2").setAttribute("d", r2); track.querySelector(".ties").setAttribute("d", ties);
    cw = small ? 74 : 116; gapc = cw + (small ? 7 : 10); if (calm) pos = len * .98; ride(0); if (calm) frame(0);
  };
  const at = s => { const f = s / len * 700, i = Math.max(0, Math.min(699, f | 0)), k = Math.max(0, Math.min(1, f - i)), a = S[i], b = S[i + 1]; let da = b[2] - a[2]; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + da * k]; };
  const ride = dt => {
    const total = len + gapc * C.length + 160; slow += (want - slow) * Math.min(1, dt * 5);
    if (!stopped) { const mid = at(Math.max(0, Math.min(len, pos - gapc * 4)))[1] / H; pos += dt * slow * (small ? 150 : 210) * (.42 + 1.35 * Math.pow(Math.max(0, mid), 1.4)); if (pos > total) pos = 0; }
    cars.forEach((b, i) => { const s = pos - i * gapc, off = s < 0 || s > len; b.style.visibility = off ? "hidden" : "visible"; if (off) return; const [x, y, a] = at(s); b.style.transform = `translate(${x}px,${y}px) rotate(${a - Math.PI}rad) translate(-50%,-100%)`; });
  };

  /* ---------- Choosing a city ---------- */
  const pass = $(".card"), NOTE = pass.querySelector("small").textContent, ease = x => 1 - Math.pow(1 - x, 4), wrap = d => ((d + 540) % 360 + 360) % 360 - 180;
  const show = c => {
    sel = c; const q = s => pass.querySelector(s); pass.style.setProperty("--h", HUE[c.id]); q("img").src = c.img; q("img").alt = c.alt; q("strong").textContent = c.n; q("p").textContent = c.d; q(".cost").textContent = c.p; q(".buy").href = c.buy; q(".buy").textContent = c.cta || `Get the ${c.n} pass`; q("small").textContent = c.note || NOTE; q(".read").href = c.guide;
    const now = new Date(); q(".stamp").innerHTML = "<b></b><span></span>"; q(".stamp b").textContent = c.id.toUpperCase(); q(".stamp span").textContent = now.toLocaleDateString("en-GB", {day:"numeric", month:"short", year:"numeric"});
    dirty = true; hero.classList.remove("open"); void pass.offsetWidth; hero.classList.add("open"); if (!got.includes(c.id)) got.push(c.id); try { localStorage.setItem("easypass-stamps", JSON.stringify(got)); } catch (e) {} book(); $("#said").textContent = `${c.n}${c === USA ? "" : " pass"}, ${c.p}. ${got.length} of ${C.length} stops stamped.`;
  };
  const fly = (c, turns = 0) => { hero.classList.remove("open"); sel = null; const a = lon, b = lat; let d = wrap(c.lon - lon) + 360 * turns; tw = {t:0, T:calm ? .01 : turns ? 2.7 : 1.15, a, b, d, e:c.lat - (small ? 2 : 6) - lat, c}; book(c); };
  const spin = dir => { const left = C.filter(c => !got.includes(c.id)), pool = left.length ? left : C.filter(c => c !== sel); fly(pool[Math.random() * pool.length | 0], dir || 1); };
  const pins = $(".pins"); C.forEach(c => { const l = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.textContent = c.id.toUpperCase(); b.dataset.id = c.id; b.style.setProperty("--h", HUE[c.id]); b.onclick = () => fly(c); l.append(b); pins.append(l); });
  const book = n => { pins.querySelectorAll("button").forEach(b => { const c = C.find(c => c.id === b.dataset.id), y = got.includes(c.id); b.classList.toggle("got", y); b.setAttribute("aria-pressed", c === (n || sel)); b.setAttribute("aria-label", `${c.id === "usa" ? "" : c.id.toUpperCase() + ", "}${c.n}${y ? ", stamped" : ""}`); }); $(".tally").textContent = got.length ? `${got.length} of ${C.length} stamped` : "Collect all ten stamps"; };
  $(".spin").onclick = () => spin(1);
  const stop = $(".halt"); stop.onclick = () => { stopped = !stopped; stop.textContent = stopped ? "Start the ride" : "Stop the ride"; if (!stopped && calm) requestAnimationFrame(loop); }; if (calm) stop.hidden = true;
  $(".shut").onclick = () => { dirty = true; hero.classList.remove("open"); sel = null; book(); };

  const globe = $(".grab");
  globe.addEventListener("pointerdown", e => { hold = {x:e.clientX, y:e.clientY, t:performance.now(), m:0}; vel = 0; tw = null; globe.setPointerCapture(e.pointerId); });
  globe.addEventListener("pointermove", e => { if (!hold) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y, n = performance.now(), k = 57 / E.r; hold.m += Math.abs(dx) + Math.abs(dy); if (hold.m > 6) { hero.classList.remove("open"); sel = null; } lon -= dx * k; lat = Math.max(-20, Math.min(68, lat + dy * k * (e.pointerType === "touch" ? 0 : 1))); vel = vel * .6 + (dx * k / Math.max(8, n - hold.t)) * .4; hold.x = e.clientX; hold.y = e.clientY; hold.t = n; if (calm) frame(0); });
  const let_go = e => { if (!hold) return; const h = hold; hold = null; const o = hero.getBoundingClientRect();
    if (h.m <= 6) { let best = null, m = 34; for (const c of C) { const [x, y, z] = spot(c), q = Math.hypot(x - (e.clientX - o.left), y - (e.clientY - o.top)); if (z > 0 && q < m) { m = q; best = c; } } if (best) fly(best); return; }
    if (Math.abs(vel) > .09) return spin(vel > 0 ? -1 : 1);
    fly(C.map(c => [Math.hypot(wrap(c.lon - lon), c.lat - lat), c]).sort((a, b) => a[0] - b[0])[0][1]); };
  globe.addEventListener("pointerup", let_go); globe.addEventListener("pointercancel", () => hold = null);
  pass.addEventListener("pointermove", e => { if (calm) return; const b = pass.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height; pass.style.setProperty("--fx", u * 100 + "%"); pass.style.setProperty("--fy", v * 100 + "%"); pass.style.setProperty("--ry", (u - .5) * 14 + "deg"); pass.style.setProperty("--rx", (.5 - v) * 10 + "deg"); });

  /* ---------- Loop ---------- */
  let last = 0, seen = true;
  const frame = t => {
    if (U) { const k = gl.width / W; g.viewport(0, 0, gl.width, gl.height); g.uniform2f(U.c, E.x * k, E.y * k); g.uniform1f(U.r, E.r * k); g.uniform1f(U.lon, lon * rad); g.uniform1f(U.lat, lat * rad); g.uniform1f(U.h, gl.height); g.uniform1f(U.t, t / 1000); g.drawArrays(g.TRIANGLES, 0, 3);
      if (!probed && ready > 1) { probed = true; const s = performance.now(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); if (performance.now() - s > 40) { still = true; lay(); } } }
    beams(t);
  };
  const loop = t => {
    if (!seen) { last = 0; return; }
    const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
    if (tw) { tw.t += dt || (calm ? 1 : 0); const x = ease(Math.min(1, tw.t / tw.T)); lon = tw.a + tw.d * x; lat = tw.b + tw.e * x; if (tw.t >= tw.T) { const c = tw.c; lon = wrap(lon); tw = null; show(c); } }
    else if (!hold && !sel && !still) lon += dt * 2.2;
    ride(dt);
    // The slow drift needs no more than 30 frames a second; spins and drags get every frame.
    if (tw || hold || dirty || (!still && t - drawn > 30)) { if (!still || ready > 1 || !U) { dirty = false; drawn = t; frame(t); } } requestAnimationFrame(loop);
  };
  new IntersectionObserver(e => { const v = e[0].isIntersecting; if (v && !seen) { seen = true; requestAnimationFrame(loop); } else seen = v; }).observe(hero);
  new ResizeObserver(() => { if (hero.clientWidth !== W || hero.clientHeight !== H) lay(); }).observe(hero);
  lay(); book(); requestAnimationFrame(loop);

  /* ---------- Museum: torch, swinging frames, and a roar ---------- */
  const m = $(".museum"), dino = $(".dino"); let ac = null, busy = false;
  m.addEventListener("pointermove", e => { const b = m.getBoundingClientRect(); m.style.setProperty("--tx", e.clientX - b.left + "px"); m.style.setProperty("--ty", e.clientY - b.top + "px"); });
  const sound = () => {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const t = ac.currentTime + .05, D = 2.1, out = ac.createGain(), lp = ac.createBiquadFilter(), sh = ac.createWaveShaper(), cv = new Float32Array(257);
      for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 5); sh.curve = cv; lp.type = "lowpass"; lp.Q.value = 5; lp.frequency.setValueAtTime(260, t); lp.frequency.linearRampToValueAtTime(1250, t + .4); lp.frequency.exponentialRampToValueAtTime(170, t + D);
      out.gain.setValueAtTime(.0001, t); out.gain.exponentialRampToValueAtTime(.32, t + .22); out.gain.setValueAtTime(.32, t + 1.1); out.gain.exponentialRampToValueAtTime(.0001, t + D); sh.connect(lp); lp.connect(out); out.connect(ac.destination);
      const n = ac.createBuffer(1, ac.sampleRate * D, ac.sampleRate), q = n.getChannelData(0); let z = 0; for (let i = 0; i < q.length; i++) { z = z * .97 + (Math.random() * 2 - 1) * .03; q[i] = z * 9 * (.6 + .4 * Math.sin(i / ac.sampleRate * 170)); }
      const ns = ac.createBufferSource(); ns.buffer = n; ns.connect(sh); ns.start(t);
      for (const [f, v] of [[74, .5], [111, .3], [49, .5]]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(f * .8, t); o.frequency.linearRampToValueAtTime(f * 1.5, t + .35); o.frequency.exponentialRampToValueAtTime(f * .5, t + D); a.gain.value = v; o.connect(a); a.connect(sh); o.start(t); o.stop(t + D); }
    } catch (e) {}
  };
  const roar = () => { if (busy) return; busy = true; sound(); m.classList.add("roaring"); setTimeout(() => { m.classList.remove("roaring"); busy = false; }, 2200); };
  dino.onclick = $(".roar").onclick = roar;
}
