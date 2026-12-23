/* Caucasus Enduro Tours : la page suit une ligne de crête. Aucune librairie. Sans ce fichier, ou en « animations réduites », tout reste lisible. */
(function () {
  var R = document.documentElement, IMG = document.currentScript.dataset.img, PETIT = innerWidth < 700;
  var $ = function (s, c) { return (c || document).querySelector(s); }, $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var lim = function (v, a, b) { return v < a ? a : v > b ? b : v; }, pas = function (a, b, v) { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, vers = function (k, dt) { return 1 - Math.exp(-dt * k); };
  var hasard = function (a, b) { return a + Math.random() * (b - a); };

  /* un circuit visé par l'adresse s'ouvre */
  function ouvre() { var d = location.hash && document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } }
  addEventListener('hashchange', ouvre); ouvre();

  /* bouton rond : seulement quand aucun bouton de contact n'est à l'écran */
  var fab = $('.fab');
  if (fab && 'IntersectionObserver' in window) {
    var vus = new Set(), rond = function () { fab.classList.toggle('vu', !vus.size && scrollY > innerHeight * .9); };
    var oeil = new IntersectionObserver(function (l) { l.forEach(function (e) { e.isIntersecting ? vus.add(e.target) : vus.delete(e.target); }); rond(); }, { threshold: .2 });
    $$('.btn[href*="wa.me"],.contact').forEach(function (b) { oeil.observe(b); }); addEventListener('scroll', rond, { passive: true });
  }
  /* sans animations, les quatre étapes sont des fiches avec photo */
  if (!R.classList.contains('pret')) { $$('.etapes noscript').forEach(function (n) { n.outerHTML = n.textContent; }); return; }

  /* boucle d'image : arrêtée hors écran et onglet caché */
  function tic(el, fn) {
    var vu = false, en = false, av = 0;
    function b(n) { if (!vu || document.hidden) { en = false; return; } var dt = lim((n - av) / 1000, 0, .05); av = n; fn(n / 1000, dt); requestAnimationFrame(b); }
    function go() { if (!en) { en = true; av = performance.now(); requestAnimationFrame(b); } }
    new IntersectionObserver(function (l) { vu = l[l.length - 1].isIntersecting; if (vu) go(); }, { rootMargin: '80px 0px' }).observe(el);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) go(); });
  }
  var tx = 0, ty = 0, mx = 0, my = 0, bouge = -99;
  addEventListener('pointermove', function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; bouge = performance.now() / 1000; }, { passive: true });
  function camera(t, dt) { var libre = t - bouge > 2.5, k = vers(3, dt); mx += ((libre ? Math.sin(t * .42) * .7 : tx) - mx) * k; my += ((libre ? Math.cos(t * .31) * .4 : ty) - my) * k; }

  /* ---------- photo vivante : relief, nuages qui avancent, leurs ombres qui courent sur les pentes, vent dans l'herbe ---------- */
  var BRUIT;
  function bruit() {
    if (BRUIT) return BRUIT; var N = 256, o = new Float32Array(N * N), i, j, k, s = 7, al = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    [[4, 1], [8, .55], [16, .3], [32, .16], [64, .08]].forEach(function (q) {
      var n = q[0], g = []; for (i = 0; i < n * n; i++) g.push(al());
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var x = i / N * n, y = j / N * n, a = x | 0, b = y | 0, u = x - a, v = y - b, c = (a + 1) % n, d = (b + 1) % n; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); o[j * N + i] += q[1] * ((g[b * n + a] * (1 - u) + g[b * n + c] * u) * (1 - v) + (g[d * n + a] * (1 - u) + g[d * n + c] * u) * v); }
    });
    var m = 0, e = 0; for (k = 0; k < N * N; k++) m += o[k]; m /= N * N; for (k = 0; k < N * N; k++) e += (o[k] - m) * (o[k] - m); e = Math.sqrt(e / N / N);
    BRUIT = new Uint8Array(N * N); for (k = 0; k < N * N; k++) BRUIT[k] = lim(128 + (o[k] - m) / e * 44, 0, 255); return BRUIT;
  }
  var VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0.,1.);}';
  var FS = 'precision highp float;varying vec2 u;uniform sampler2D a,b,n;uniform vec2 s,o,c;uniform float z,v,t,y,k;' +
    'float br(vec2 p){return texture2D(n,p).r;}' +
    'void main(){vec2 T=o+((u-.5)*z+.5)*s+vec2(0.,y),m=o+vec2(.56,.40)*s,w=T;float d=texture2D(b,T).r;' +
    'for(int i=0;i<5;i++){w=m+(T-m)*(1.-v*(.06+.6*d))-c*(d-.30)*s;d=mix(d,texture2D(b,w).r,.6);}' +
    'w=clamp(w,vec2(.002),vec2(.998));vec4 D=texture2D(b,w);' +
    'w.x+=D.b*sin(w.y*400.+t*2.8+br(w*3.)*16.)*.0011;' +
    'float p1=fract(t*.055),p2=fract(t*.055+.5);vec2 f=vec2(.034*D.g,0.);' +
    'vec3 q=mix(texture2D(a,w-f*(p1-.5)).rgb,texture2D(a,w-f*(p2-.5)).rgb,abs(p1*2.-1.));' +
    'float l=1.-smoothstep(0.,.035,D.g),e=1./(d+.15);vec2 g=vec2((w.x-.5)*e*.20,e*.17);' +
    'float h=smoothstep(.47,.62,br(g+t*vec2(-.013,.004))*.7+br(g*2.3+t*vec2(-.021,.003))*.3)*l*k;' +
    'q*=mix(vec3(1.07,1.06,1.03),vec3(.44,.53,.66),h);' +
    'q*=1.+D.b*(br(vec2(w.x*2.4,w.y*7.)+t*vec2(-.11,.02))-.5)*.42;gl_FragColor=vec4(q,1.);}';
  function vallee(h) {
    var im = $('img', h), E = { x: 0, y: 0, v: 0, z: 1, haut: 0, k: +(h.dataset.ombre || .85), dessine: function () {} };
    function go() {
      var cv = document.createElement('canvas'), g = cv.getContext('webgl', { antialias: false, alpha: false }), dm = new Image(); if (!g) return;
      var inf = g.getExtension('WEBGL_debug_renderer_info');
      if (/swift|llvmpipe|software|basic render/i.test(g.getParameter(inf ? 37446 : 7937))) {   /* pas de carte graphique : la photo reste nette, la caméra descend par le cadrage */
        var P0 = getComputedStyle(im).objectPosition.split(' ').map(parseFloat), av = '';
        E.dessine = function () { var w = h.clientWidth, H = h.clientHeight, k = Math.max(w / im.naturalWidth, H / im.naturalHeight), r = 1 - H / (im.naturalHeight * k), n = P0[0] + '% ' + (r > .01 ? lim(P0[1] + E.haut / r * 100, 0, 100) : P0[1]).toFixed(1) + '%|scale(' + (1 / Math.min(1, E.z)).toFixed(3) + ')'; if (n !== av) { av = n; n = n.split('|'); im.style.objectPosition = n[0]; im.style.transform = n[1]; } };
        E.pret = true; return;
      }
      dm.onload = function () {
        var P = g.createProgram(), sh = function (t, s) { var x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); g.attachShader(P, x); };
        sh(35633, VS); sh(35632, FS); g.linkProgram(P); if (!g.getProgramParameter(P, 35714)) return; g.useProgram(P);
        g.bindBuffer(34962, g.createBuffer()); g.bufferData(34962, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 35044); var l = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, 5126, false, 0, 0);
        var vu = 0, U = {}; 'a b n s o c z v t y k'.split(' ').forEach(function (n) { U[n] = g.getUniformLocation(P, n); });
        [im, dm, null].forEach(function (i, n) {
          g.activeTexture(33984 + n); g.bindTexture(3553, g.createTexture()); var r = i ? 33071 : 10497; g.texParameteri(3553, 10242, r); g.texParameteri(3553, 10243, r); g.texParameteri(3553, 10241, 9729); g.texParameteri(3553, 10240, 9729);
          if (i) g.texImage2D(3553, 0, 6407, 6407, 5121, i); else g.texImage2D(3553, 0, 6409, 256, 256, 0, 6409, 5121, bruit()); g.uniform1i(U['abn'[n]], n);
        });
        cv.setAttribute('aria-hidden', 'true'); im.after(cv);
        function taille() {
          var w = h.clientWidth, H = h.clientHeight, d = Math.min(devicePixelRatio || 1, PETIT ? 1.6 : 1.5); if (!w || !H) return; cv.width = Math.round(w * d); cv.height = Math.round(H * d); g.viewport(0, 0, cv.width, cv.height);
          var k = Math.max(w / im.naturalWidth, H / im.naturalHeight), sx = w / (im.naturalWidth * k), sy = H / (im.naturalHeight * k), p = getComputedStyle(im).objectPosition.split(' ').map(function (v) { return parseFloat(v) / 100; }); g.uniform2f(U.s, sx, sy); g.uniform2f(U.o, (1 - sx) * p[0], (1 - sy) * p[1]);
        }
        new ResizeObserver(taille).observe(h); taille();
        E.dessine = function (t, calme) { if (t - vu < (calme ? .030 : 0)) return; vu = t; g.uniform2f(U.c, E.x, E.y); g.uniform1f(U.v, E.v); g.uniform1f(U.z, E.z); g.uniform1f(U.t, t % 1000 + 20); g.uniform1f(U.y, E.haut); g.uniform1f(U.k, E.k); g.drawArrays(5, 0, 4); };
        E.pret = true; cv.style.opacity = 1;
      };
      dm.src = im.dataset.depth;
    }
    im.complete && im.naturalWidth ? go() : im.addEventListener('load', go); return E;
  }
  /* pages intérieures : la photo du haut vit seule, on s'y pose */
  $$('.vallee:not(.haut .vallee)').forEach(function (h) {
    var V = vallee(h), t0 = 0, rl = +(h.dataset.relief || 1); tic(h, function (t, dt) { if (!V.pret) return; if (!t0) t0 = t; camera(t, dt); var e = 1 - Math.pow(1 - lim((t - t0) / 2.2, 0, 1), 3); V.x = mx * .035 * rl; V.y = (.30 * (1 - e) + my * .02) * rl; V.haut = -.05 * (1 - e); V.v = (.06 + .05 * Math.sin(t * .16) - .14 * (1 - e)) * rl; V.z = rl ? .97 + .03 * (1 - e) : .93 + .07 * (1 - e); V.dessine(t); });
  });

  /* ---------- poussière ---------- */
  function bouffee(c, n, N) {
    var s = document.createElement('canvas'), g; N = N || 128; s.width = s.height = N; var x = s.getContext('2d'), i;
    for (i = 0; i < 26; i++) { var a = hasard(0, 6.28), r = Math.pow(Math.random(), .7) * N * .26, q = hasard(N * .10, N * .24), X = N / 2 + Math.cos(a) * r, Y = N / 2 + Math.sin(a) * r, l = hasard(.86, 1.12); g = x.createRadialGradient(X, Y, 0, X, Y, q); var k = c.map(function (v) { return Math.min(255, v * l) | 0; }).join(','); g.addColorStop(0, 'rgba(' + k + ',' + n + ')'); g.addColorStop(1, 'rgba(' + k + ',0)'); x.fillStyle = g; x.fillRect(0, 0, N, N); }
    return s;
  }
  var TERRE = bouffee([206, 124, 66], .30), PRE = bouffee([196, 180, 142], .26), ROC = bouffee([186, 180, 170], .26), NEIGE = bouffee([240, 246, 255], .34);
  function tourbillon() {   /* terre en suspension, plein écran */
    var s = document.createElement('canvas'), n = bruit(), N = 256; s.width = s.height = N; var x = s.getContext('2d'), d = x.createImageData(N, N), k, q; for (k = 0; k < N * N; k++) { q = lim((n[k] - 50) / 150, 0, 1); q = q * q * (3 - 2 * q); d.data[k * 4] = 122 + 112 * q; d.data[k * 4 + 1] = 62 + 116 * q; d.data[k * 4 + 2] = 32 + 90 * q; d.data[k * 4 + 3] = 255; } x.putImageData(d, 0, 0); return s;
  }
  function Poudre(max) { this.l = []; this.max = max; }
  Poudre.prototype.jette = function (p) { if (this.l.length >= this.max) this.l.shift(); p.t = 0; this.l.push(p); };
  Poudre.prototype.trace = function (x, dt, dx, G) {
    this.l = this.l.filter(function (p) { return (p.t += dt) < p.d; });
    this.l.forEach(function (p) {
      p.x += p.vx * dt; p.y += p.vy * dt; var q = p.t / p.d, X = p.x - dx;
      if (p.i) { p.vx *= Math.exp(-dt * 2.2); p.vy *= Math.exp(-dt * 1.8); var s = p.s * (.35 + 1.25 * Math.sqrt(q)); x.globalAlpha = p.o * Math.min(1, q * 9) * Math.pow(1 - q, 1.3); x.drawImage(p.i, X - s / 2, p.y - s / 2, s, s); }
      else { p.vy += G * dt; x.globalAlpha = Math.min(1, (1 - q) * 3); x.fillStyle = p.c; x.beginPath(); x.ellipse(X, p.y, p.s * .55, p.s * .42, p.s + q * 6, 0, 6.3); x.fill(); }
    }); x.globalAlpha = 1;
  };
  function toile(c, w, h, d) { c.width = Math.round(w * d); c.height = Math.round(h * d); var x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return x; }

  var REL = {"L":6.45,"k":0.75,"y":[0.7052,0.7048,0.7038,0.7021,0.6995,0.6965,0.6931,0.69,0.6873,0.6851,0.6835,0.6823,0.6811,0.6799,0.6786,0.6772,0.6758,0.6747,0.674,0.6736,0.6735,0.6733,0.6729,0.6723,0.6715,0.6708,0.6705,0.6709,0.6724,0.6749,0.6782,0.6822,0.6863,0.6901,0.6935,0.6964,0.6987,0.7007,0.7024,0.7039,0.7052,0.7061,0.7064,0.7059,0.7049,0.7034,0.7017,0.7002,0.6991,0.6984,0.6982,0.698,0.6977,0.6968,0.6951,0.6928,0.6899,0.6868,0.6836,0.6807,0.6781,0.6757,0.6734,0.6711,0.6687,0.6662,0.664,0.6621,0.6606,0.6596,0.6587,0.6576,0.6561,0.6537,0.6503,0.646,0.6409,0.6354,0.6301,0.6251,0.6208,0.6171,0.6139,0.6112,0.6089,0.6069,0.6054,0.6047,0.6048,0.6059,0.608,0.6109,0.6142,0.6176,0.6209,0.6238,0.6266,0.6295,0.6328,0.6367,0.6413,0.6464,0.6518,0.6571,0.662,0.6663,0.6701,0.6736,0.677,0.6806,0.6844,0.6883,0.692,0.6953,0.6981,0.7005,0.7025,0.7045,0.7069,0.7099,0.7136,0.7179,0.7225,0.727,0.731,0.7344,0.7371,0.7392,0.741,0.7427,0.7445,0.7461,0.7476,0.7486,0.7491,0.7491,0.7487,0.7481,0.7477,0.7477,0.7483,0.7493,0.7505,0.7516,0.7522,0.7521,0.7512,0.7497,0.7479,0.746,0.7442,0.7427,0.7414,0.7402,0.739,0.7378,0.7365,0.7353,0.7344,0.7339,0.734,0.7345,0.7351,0.7354,0.7351,0.7338,0.7316,0.7286,0.7251,0.7215,0.7181,0.715,0.7123,0.7098,0.7073,0.7048,0.702,0.6992,0.6965,0.694,0.6918,0.69,0.6884,0.6867,0.6845,0.6818,0.6785,0.6748,0.671,0.6675,0.6645,0.6623,0.6607,0.6595,0.6584,0.657,0.655,0.6523,0.649,0.645,0.6407,0.636,0.6309,0.6253,0.619,0.6119,0.604,0.5957,0.5872,0.5791,0.5717,0.5652,0.5597,0.5549,0.5507,0.5465,0.5421,0.5373,0.5321,0.5266,0.521,0.5155,0.5102,0.505,0.4998,0.4945,0.4891,0.4837,0.4786,0.4741,0.4705,0.4679,0.4663,0.4656,0.4653,0.4652,0.465,0.4647,0.4644,0.4643,0.4647,0.4658,0.4678,0.4705,0.4739,0.4776,0.4817,0.4859,0.4904,0.4952,0.5006,0.5065,0.5127,0.5189,0.525,0.5305,0.5353,0.5393,0.5428,0.5459,0.549,0.5523,0.556,0.56,0.5642,0.5683,0.572,0.5753,0.5782,0.5806,0.5828,0.5848,0.5867,0.5883,0.5893,0.5897,0.5893,0.5882,0.5866,0.5849,0.5835,0.5828,0.583,0.5842,0.586,0.5883,0.5906,0.5928,0.5946,0.5962,0.5976,0.599,0.6003,0.6015,0.6024,0.6029,0.6026,0.6017,0.6001,0.5983,0.5965,0.5951,0.5943,0.5942,0.5944,0.5947,0.5948,0.5945,0.5935,0.5921,0.5904,0.5887,0.5872,0.586,0.5851,0.5844,0.5837,0.5829,0.582,0.5813,0.5809,0.581,0.5818,0.5831,0.5847,0.5862,0.5872,0.5873,0.5864,0.5846,0.5822,0.5793,0.5764,0.5737,0.5711,0.5687,0.5662,0.5636,0.5609,0.5582,0.5557,0.5535,0.5518,0.5505,0.5495,0.5484,0.547,0.545,0.5424,0.5392,0.5357,0.5325,0.5297,0.5275,0.5262,0.5254,0.525,0.5247,0.5243,0.5238,0.5233,0.5229,0.5227,0.5227,0.5229,0.523,0.5227,0.5218,0.5202,0.518,0.5157,0.5135,0.512,0.5112,0.5114,0.5124,0.5138,0.5155,0.517,0.5184,0.5195,0.5206,0.5218,0.5232,0.5247,0.5262,0.5274,0.5282,0.5285,0.5283,0.5278,0.5274,0.5274,0.5279,0.529,0.5304,0.5319,0.5329,0.5333,0.5329,0.5317,0.5299,0.5278,0.5258,0.5239,0.5221,0.5205,0.5189,0.5172,0.5154,0.5139,0.5128,0.5123,0.5126,0.5137,0.5154,0.5172,0.5188,0.5198,0.52,0.5194,0.5183,0.5169,0.5155,0.5144,0.5134,0.5126,0.5117,0.5106,0.5095,0.5087]};
  var raid = $('.raid');
  if (raid) (function () {
    var ecran = $('.ecran', raid), haut = $('.haut', raid), route = $('.route', raid), pil = $('.pilote', raid), herbe = $('.herbe', raid), titre = $('.titre', raid), btn = $('.btn', titre), gaz = $('.gaz', raid), c1 = $('.pou', raid), c2 = $('.voile', raid), c3 = $('.monde', raid);
    var V = vallee($('.vallee', haut)), W, H, N, x1, x2, x3, pl, pt, pw, ph, YO, FH, KM, BX, por;
    function taille() {
      W = ecran.clientWidth; H = ecran.clientHeight; N = (raid.offsetHeight - H) / H; por = W / H < 1; x1 = toile(c1, W, H, PETIT ? 1 : .7); x2 = toile(c2, W, H, PETIT ? .5 : .36); x3 = toile(c3, W, H, Math.min(devicePixelRatio || 1, PETIT ? 1.7 : 1.5));
      pl = pil.offsetLeft; pt = pil.offsetTop; pw = pil.offsetWidth; ph = pil.offsetHeight; YO = por ? (H < 740 ? -.15 : -.11) : 0; FH = (por ? .70 : .79) * H; KM = (por ? H < 740 ? .17 : .205 : .27) * H / 210; BX = W * (por ? .40 : .50); regle();
    }
    /* images du voyage : chargées dès qu'on descend, ou quand la page est au repos */
    var im = {}, pretes = false, demande = false;
    function charge() {
      if (demande) return; demande = true; var s = PETIT ? '-s' : '', L = [['fond0', s], ['fond1', s], ['sol0', s], ['sol1', s], ['sol2', s], ['sol3', s], ['sol4', s], ['moto', ''], ['roue', '']];
      Promise.all(L.map(function (n) { var i = im[n[0]] = new Image(); i.src = IMG + n[0] + n[1] + '.webp'; return i.decode ? i.decode().catch(function () {}) : new Promise(function (r) { i.onload = r; }); })).then(function () { pretes = true; });
    }
    addEventListener('scroll', charge, { passive: true, once: true }); addEventListener('load', function () { setTimeout(charge, 1800); });

    /* ---------- à toucher : tenir le pilote, c'est ouvrir les gaz ---------- */
    var tenu = 0, g = 0, chaud = 0, tv = 0;
    function ouvreGaz(e) { tenu = 1; gaz.classList.add('on'); if (e.pointerId !== undefined && e.type === 'pointerdown' && e.pointerType === 'mouse') e.preventDefault(); } function lache() { tenu = 0; gaz.classList.remove('on'); }
    [gaz, pil].forEach(function (b) { b.addEventListener('pointerdown', ouvreGaz); b.addEventListener('contextmenu', function (e) { e.preventDefault(); }); }); ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { addEventListener(n, lache); });
    gaz.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { ouvreGaz(e); e.preventDefault(); } }); gaz.addEventListener('keyup', lache);

    /* ---------- l'ouverture ---------- */
    var t0 = 0, p = 0, po = new Poudre(PETIT ? 70 : 110), reste = 0, freine = 0, pAvant = 0;
    function terreVole(X, Y, k, n, f) { for (var i = 0; i < n; i++) po.jette({ x: X + hasard(-6, 6), y: Y, vx: -hasard(.25, 1.05) * H * k * f, vy: -hasard(.25, .95) * H * k * f, d: hasard(.45, 1), s: hasard(2, 6.5) * k, c: Math.random() < .7 ? '#3d2c1a' : '#6d7a2c' }); }
    function ouverture(t, dt, c0) {
      var a = t0 ? t - t0 : 0, e = 1 - Math.pow(1 - lim(a / 2.5, 0, 1), 3), sc = Math.min(1, W / 900 + .35);
      /* la caméra : le ciel, les sommets, puis l'herbe qui monte */
      V.x = mx * (por ? .030 : .040); V.y = .95 * (1 - e) + my * .02 - .10 * pas(0, .32, p); V.haut = -.20 * (1 - e) - .02; V.v = -.22 * (1 - e) + .05 * e + .26 * pas(0, .36, p); V.z = .97 + .13 * (1 - e); V.dessine(t, a > 3 && Math.abs(c0 - p) < .0005 && t - bouge > 1);
      herbe.style.transform = 'translate3d(' + (-mx * W * .022 - pas(.02, .36, p) * W * .06).toFixed(1) + 'px,' + ((1 - e) * H * .34 - my * 5 + pas(.02, .36, p) * H * .06).toFixed(1) + 'px,0) scale(' + (1 + .10 * pas(0, .36, p)).toFixed(3) + ')';
      /* le pilote arrive par la crête, freine, pose le pied */
      var u = lim((a - .30) / 1.70, 0, 1), k = 1 - Math.pow(1 - u, 2.5), s = .40 + .60 * Math.pow(k, 1.35), T = a - .30 - .92, cale = T > 0 ? Math.exp(-3.6 * T) : 0, part = pas(.005, .27, p); part *= part;
      g += (tenu - g) * vers(tenu ? 7 : 5, dt); var dv = Math.min(.5, t - (tv || t)); tv = t; chaud = lim(chaud + (tenu ? dv * 1.1 : -dv * .6), 0, 1); btn.classList.toggle('chaud', chaud > .45);
      var X = -(1 - k) * (pl + pw * .95) + part * W * .80 + g * W * .010 - mx * W * .012, Y = -(1 - k) * H * .085 + part * H * .05 + (1 - k) * Math.abs(Math.sin(a * 10)) * -H * .020 + (u >= 1 ? Math.sin(t * 88) * (.35 + g * 1.5) + Math.sin(t * 1.7) * .9 : 0);
      var rot = -3 * (1 - k) + 7.5 * cale * Math.sin(T * 7.5) - 5.2 * g + Math.sin(t * 71) * .30 * g - 5 * Math.sin(part * 3.14), sq = 1 - .055 * cale * Math.sin(T * 11 + .4) - .012 * g;
      s *= 1 + .30 * part; pil.style.transform = 'translate3d(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + s.toFixed(4) + ',' + (s * sq).toFixed(4) + ')'; pil.style.opacity = u > .01 || !t0 && a > 3 ? 1 : 0;
      /* poussière sous la roue arrière */
      var rx = pl + X + pw * (.45 + (.17 - .45) * s), ry = pt + Y + ph * (.88 - .02 * s), roule = u < .93 && t0 ? 1 - k * .5 : 0, dp = Math.abs(p - pAvant) / Math.max(dt, .001); pAvant = p;
      reste += dt * (roule * 62 + g * 52 + Math.min(1, dp * 2) * part * 60); while (reste > 1) { reste--; po.jette({ i: PRE, x: rx + hasard(-8, 8), y: ry - 4, vx: -hasard(.05, .42) * H * (g > .3 ? 1.5 : 1), vy: -hasard(.02, .20) * H, d: hasard(.6, 1.35), s: hasard(60, 170) * s * sc * 1.15, o: .8 }); if (g > .25 || Math.random() < .3) terreVole(rx, ry, sc, g > .25 ? 2 : 1, g > .25 ? 1 : .6); }
      if (T > 0 && T < .5) { freine += dt * 60; while (freine > 1) { freine--; po.jette({ i: PRE, x: pl + X + pw * hasard(.05, .9), y: ry + hasard(-6, 14), vx: hasard(.05, .55) * H, vy: -hasard(.02, .16) * H, d: hasard(.7, 1.6), s: hasard(90, 230) * sc, o: .75 }); if (Math.random() < .5) po.jette({ x: pl + X + pw * .3, y: ry, vx: hasard(.1, .8) * H, vy: -hasard(.15, .6) * H, d: .8, s: hasard(2, 6) * sc, c: '#3d2c1a' }); } }
      x1.clearRect(0, 0, W, H); po.trace(x1, dt, 0, H * 2.1);
      titre.style.opacity = 1 - pas(.05, .18, p); titre.style.transform = 'translate3d(0,' + (-p * H * .45).toFixed(1) + 'px,0)'; titre.style.visibility = p > .185 ? 'hidden' : ''; gaz.style.opacity = pas(1.9, 2.5, a) * (1 - pas(.01, .09, p)); gaz.style.visibility = p > .10 ? 'hidden' : '';
    }

    /* ---------- le nuage de terre : on passe de la prairie au désert ---------- */
    var LAMPE = document.createElement('canvas'), lc; LAMPE.width = LAMPE.height = 256; lc = LAMPE.getContext('2d'); var lg = lc.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, 1], [.06, .95], [.14, .5], [.35, .18], [1, 0]].forEach(function (q) { lg.addColorStop(q[0], 'rgba(255,226,164,' + q[1] + ')'); }); lc.fillStyle = lg; lc.fillRect(0, 0, 256, 256);
    var i, TB = tourbillon(), BR = [bouffee([170, 92, 46], .30, 256), bouffee([214, 138, 78], .30, 256), bouffee([238, 186, 130], .24, 256)], GR = []; for (i = 0; i < 46; i++) GR.push({ x: hasard(.1, 1.1), y: hasard(.15, 1.15), v: hasard(.7, 2.2), s: hasard(1.5, 6), b: hasard(0, .5), c: Math.random() < .6 ? '#4a2412' : '#e8b98a' });
    var B = []; for (i = 0; i < 30; i++) B.push({ x: (i % 6 + hasard(.1, .9)) / 6, y: ((i / 6 | 0) + hasard(.1, .9)) / 5, b: hasard(0, .30), s: hasard(.55, 1.0), i: i % 5 ? i % 2 : 2 });
    B.sort(function (a, b) { return b.y - a.y; });
    function rideau(q) {
      x2.clearRect(0, 0, W, H); if (q <= 0 || q >= 1) return; var M = Math.max(W, H);
      var f = pas(.36, .50, q) * (1 - pas(.56, .69, q));
      if (f < 1) B.forEach(function (n) { var k = pas(n.b * .6, n.b * .6 + .40, q), o = pas(n.b * .6, n.b * .6 + .13, q) * (1 - pas(.55 + n.b * .38, .71 + n.b * .55, q)), s = n.s * M * (.12 + 1.15 * k + .3 * q); if (o < .01) return; x2.globalAlpha = o; x2.drawImage(BR[n.i], W * (.46 + (n.x * 1.2 - .1 - .46) * k - .30 * pas(.5, 1, q) * n.s) - s / 2, H * (.90 + (n.y * 1.15 - .10 - .90) * k) - s / 2, s, s); });
      if (f > 0) { var S = M * 1.9; x2.globalAlpha = f; x2.drawImage(TB, -W * (.05 + .55 * q), -H * .15 * q, S, S); x2.globalAlpha = f * .5; x2.drawImage(TB, -W * .95 * (1 - q) * .6, -S * .30, S * 1.4, S * 1.4); }
      GR.forEach(function (n) { var u = (q - n.b) / .5; if (u <= 0 || u >= 1) return; x2.globalAlpha = Math.min(1, u * 6, (1 - u) * 6); x2.fillStyle = n.c; var z = n.s * (por ? .55 : .9); x2.beginPath(); x2.ellipse(W * (n.x - u * n.v * .7), H * (n.y - u * n.v * .55 + u * u * .7), z * (.7 + n.v * .4), z * .62, n.b * 12 + u * 7, 0, 6.3); x2.fill(); });
      /* le phare perce la poussière, puis la moto en sort */
      var la = pas(.28, .44, q) * (1 - pas(.74, .90, q)); if (la > .01) { var lx = W * (-.12 + (por ? .60 : .68) * pas(.28, .86, q)), ly = H * (.52 + YO), lt = H * (.35 + .75 * pas(.30, .64, q)); x2.globalCompositeOperation = 'lighter'; x2.globalAlpha = la * .9; x2.drawImage(LAMPE, lx - lt / 2, ly - lt / 2, lt, lt); x2.globalAlpha = la * .5; x2.drawImage(LAMPE, lx - lt * .2, ly - lt * .16, lt * 2.4, lt * .32); x2.globalCompositeOperation = 'source-over'; } x2.globalAlpha = 1;
    }

    /* ---------- le voyage : du désert rouge à la neige, une seule ligne de relief ---------- */
    var L = REL.L, K = REL.k, YS = REL.y, ETAPES = [[.276, .78], [.39, 1.10], [.80, 1.92], [.92, 2.50], [1.16, 3.90], [1.27, 4.52], [1.57, 6.12], [1.68, 6.62], [2, 7.72]], moto = { x: 0, y: 0, vy: 0, vx: 0, r: 0, tour: 0, dir: 1, sens: 1, air: 0, sq: 0, vs: 0 }, xs = 0, pw2 = new Poudre(PETIT ? 60 : 100), jet = 0, neant = true, flocons = [];
    for (i = 0; i < (PETIT ? 60 : 130); i++) flocons.push({ x: Math.random(), y: Math.random(), v: hasard(.06, .17), s: hasard(1.4, 4.2), d: Math.random() * 6 });
    function sol(x) { var k = lim(x / L, 0, .99999) * (YS.length - 1), a = k | 0; return (YS[a] + (YS[a + 1] - YS[a]) * (k - a) + YO) * H; }   /* x en hauteurs d'écran */
    var et = $$('.etapes>li', raid), bornes = [[-9, 2.15], [2.13, 4.24], [4.22, 6.40], [6.38, 99]], pq = $$('.piquet', raid).map(function (e) { return { e: e, x: +e.dataset.x }; }), intro = $('.intro', raid), pqs = $('.piquets', raid), alti = $('.alti', raid), rep = $('b', alti);
    function lieu(v, a, b) { for (var i = 1; i < ETAPES.length - 1 && ETAPES[i][a] < v; i++); var A = ETAPES[i - 1], B = ETAPES[i]; return A[b] + (B[b] - A[b]) * lim((v - A[a]) / (B[a] - A[a]), 0, 1); }
    function regle() { var bas = por ? et.reduce(function (m, l) { return Math.min(m, l.offsetTop + l.parentElement.offsetTop); }, H) : H; if (!por) pqs.style.opacity = alti.style.opacity = ''; pq.forEach(function (q) { q.e.style.setProperty('--mh', Math.min((por ? .33 : .38) * H, sol(q.x * K) - (por ? 44 : 56)).toFixed(0) + 'px'); }); $$('i', alti).forEach(function (i) { var y = (.75 - (+i.dataset.m - 800) * .00014 + YO) * H; i.style.top = y.toFixed(1) + 'px'; i.style.visibility = y + 16 > bas ? 'hidden' : ''; }); }
    et.forEach(function (l, k) { $('a', l).addEventListener('focus', function (e) { if (e.target.matches(':focus-visible') && l.style.opacity < .5) { scrollTo({ top: raid.offsetTop + lieu([1.3, 3.2, 5.3, 7.4][k], 1, 0) * H, behavior: 'instant' }); } }); });
    function poudreDe(x) { return x < 1.76 ? TERRE : x > 4.44 && x < 5.02 || x > 6.95 ? NEIGE : x > 4.0 && x < 5.3 || x > 6.4 ? ROC : PRE; }
    function voyage(t, dt) {
      if (!pretes) { x3.fillStyle = '#c4763f'; x3.fillRect(0, 0, W, H); return; }
      var but0 = lieu(p * 2 / N, 0, 1); if (Math.abs(but0 - xs) > 2.4) { xs = but0; neant = true; } xs += (but0 - xs) * vers(9, dt);
      var mxx = xs * K * H, cam = lim(mxx - BX, 0, L * H - W), rs = cam / (L * H - W), ax = moto.x, h2 = 105 * KM;
      moto.x = mxx; var vx = neant ? 0 : (mxx - ax) / Math.max(dt, .004); moto.vx += (vx - moto.vx) * vers(14, dt);
      /* appuis des deux roues, sauts quand le sol se dérobe */
      var ya = sol((mxx - h2) / H), yb = sol((mxx + h2) / H), yg = (ya + yb) / 2, pente = Math.atan2(yb - ya, 2 * h2);
      if (neant) { moto.y = yg; moto.vy = 0; moto.r = pente; neant = false; }
      moto.vy += H * 3.0 * dt; moto.y += moto.vy * dt;
      if (moto.y >= yg) { var choc = moto.vy - (yb - ya) / (2 * h2) * vx; if (moto.air > .10) { moto.vs += Math.min(1.6, choc / H * 1.1) * 5; for (var j = 0; j < 9; j++) pw2.jette({ i: poudreDe(xs), x: mxx + hasard(-h2, h2), y: yg, vx: hasard(-.3, .3) * H, vy: -hasard(.02, .16) * H, d: hasard(.5, 1.1), s: hasard(50, 130) * KM, o: .85 }); } moto.y = yg; moto.vy = lim((yb - ya) / (2 * h2) * vx, -H * 1.15, H * 2); moto.air = 0; } else { moto.air += dt; moto.y = Math.max(moto.y, yg - H * .17); }
      moto.vs += (-120 * moto.sq - 11 * moto.vs) * dt; moto.sq += moto.vs * dt; moto.sq = lim(moto.sq, -.12, .16);
      if (moto.vx < -H * .16) moto.sens = -1; else if (moto.vx > H * .05) moto.sens = 1; moto.dir += (moto.sens - moto.dir) * vers(11, dt);
      var but = moto.air > .06 ? lim(Math.atan2(moto.vy, Math.max(Math.abs(moto.vx), H * .4)) * .55, -.42, .40) * moto.sens : pente - lim(moto.vx / H, -1.4, 1.4) * .035; moto.r += (but - moto.r) * vers(moto.air > .06 ? 5 : 15, dt); moto.tour += (mxx - ax) / (44 * KM) * (moto.sens);
      /* décor */
      var x = x3, fw = FH * 5.44, bx = rs * (fw - W), hw = fw / 2; x.fillStyle = '#14211a'; x.fillRect(0, 0, W, H);
      if (bx < hw) x.drawImage(im.fond0, -bx, 0, hw + 1, FH); if (bx + W > hw) x.drawImage(im.fond1, hw - bx, 0, hw, FH);
      /* la moto, puis le sol par-dessus les crampons */
      var bas = moto.y + H * .006, d = Math.abs(moto.dir) < .12 ? .12 * (moto.dir < 0 ? -1 : 1) : moto.dir;
      x.save(); x.translate(mxx - cam, bas); x.rotate(moto.r); x.scale(KM * d, KM * (1 - moto.sq)); x.rotate(.0913); x.drawImage(im.moto, -149, -219);
      [[251, 161, 47, 47], [47, 187, 36.5, 41]].forEach(function (q) { x.save(); x.translate(q[0] - 149, q[1] - 219); x.scale(q[2] / 47, q[3] / 47); x.rotate(moto.tour); x.drawImage(im.roue, -49.8, -49.8, 99.6, 99.6); x.restore(); }); x.restore();
      var lw = L / 5 * H; for (j = 0; j < 5; j++) { var X = j * lw - cam; if (X < W && X + lw > 0) x.drawImage(im['sol' + j], Math.floor(X), (.42 + YO) * H, Math.ceil(lw) + 1, .58 * H + 1); }
      if (YO) { x.fillStyle = '#14211a'; x.fillRect(0, (1 + YO) * H, W, -YO * H + 1); }
      var vit = Math.abs(moto.vx) / H; if (!moto.air) jet += dt * Math.min(75, vit * 46); while (jet > 1) { jet--; var ar = mxx - h2 * moto.sens, pd = poudreDe(ar / H / K); pw2.jette({ i: pd, x: ar, y: sol(ar / H) - 3, vx: moto.vx * .16 - moto.sens * hasard(.05, .30) * H, vy: -hasard(.03, .22) * H, d: hasard(.55, 1.3), s: hasard(46, 128) * KM * (1 + Math.min(1, vit * .4)), o: .85 }); if (Math.random() < .55) pw2.jette({ x: ar, y: sol(ar / H) - 4, vx: moto.vx * .2 - moto.sens * hasard(.1, .7) * H, vy: -hasard(.2, .75) * H, d: .7, s: hasard(1.5, 4.5) * KM, c: pd === NEIGE ? '#f4f8ff' : pd === TERRE ? '#7a3416' : '#3b3322' }); }
      pw2.trace(x, dt, cam, H * 2.2);
      var xb = xs, ng = Math.max(pas(6.2, 7.1, xb), .75 * pas(4.15, 4.6, xb) * (1 - pas(4.95, 5.4, xb)));
      if (ng > .01) { x.fillStyle = '#fff'; flocons.forEach(function (f) { f.y += f.v * dt; f.x -= (moto.vx / W * .35 + .03 + Math.sin(t + f.d) * .015) * dt; if (f.y > 1) f.y = 0; f.x = (f.x % 1 + 1) % 1; x.globalAlpha = ng * (.35 + f.s * .14); x.beginPath(); x.arc(f.x * W, f.y * H * .86, f.s * (por ? .7 : 1), 0, 6.3); x.fill(); }); x.globalAlpha = 1; }
      /* textes, piquets, altimètre */
      et.forEach(function (l, k) { var b = bornes[k], o = pas(b[0], b[0] + .13, xb) * (1 - pas(b[1] - .13, b[1], xb)) * (k ? 1 : pas(.31, .42, p)), c = $('a', l); l.style.opacity = o.toFixed(3); c.style.pointerEvents = o > .6 ? '' : 'none'; l.style.transform = 'translate3d(' + lim(((k ? (Math.max(b[0], 0) + Math.min(b[1], 8)) / 2 : 1.2) - xb) * H * .06, por ? 0 : -46, por ? 14 : 46).toFixed(1) + 'px,0,0)'; });
      pq.forEach(function (q) { var X = q.x * K * H - cam, vu = X > -120 && X < W + 120 && !(por && q.x < 2); q.e.style.visibility = vu ? 'visible' : 'hidden'; if (vu) { q.e.style.transform = 'translate3d(' + X.toFixed(1) + 'px,' + sol(q.x * K).toFixed(1) + 'px,0)'; q.e.classList.toggle('passe', xb > q.x - .04); } });
      var io = por ? 1 - pas(.62, .76, p) : 1 - pas(.70, .84, p); if (por) pqs.style.opacity = alti.style.opacity = pas(.76, .84, p).toFixed(3); intro.style.opacity = io.toFixed(3); intro.style.transform = 'translate3d(0,' + ((1 - pas(.28, .43, p)) * H * .05 - pas(.66, .90, p) * H * .07).toFixed(1) + 'px,0)'; intro.style.visibility = io < .01 ? 'hidden' : '';
      rep.style.transform = 'translate3d(0,' + lim(sol(xb * K), 0, H).toFixed(1) + 'px,0)';
    }

    taille(); new ResizeObserver(taille).observe(ecran); if (document.fonts && document.fonts.ready) document.fonts.ready.then(taille);
    tic(raid, function (t, dt) {
      camera(t, dt); var c = lim(-raid.getBoundingClientRect().top / H, 0, N); p += (c - p) * (Math.abs(c - p) > .9 ? 1 : vers(13, dt));
      var A = p < .276, Q = (p - .02) / .47; if (A) ouverture(t, dt, c); if (!A) voyage(t, dt); rideau(Q);
      haut.style.visibility = A ? '' : 'hidden'; route.classList.toggle('vue', !A);
    });
    /* l'horloge part quand les images du premier écran sont prêtes, 2,5 s au plus tard */
    var part0 = function () { if (!t0) t0 = performance.now() / 1000; };
    Promise.all([$('.vallee img', haut), pil, herbe].map(function (i) { return i.decode ? i.decode().catch(function () {}) : 0; })).then(part0); setTimeout(part0, 2500);
  })();

  /* ---------- circuits : la ligne de crête en frise, la photo du haut suit ---------- */
  var fr = $('.frise');
  if (fr) (function () {
    var pts = $$('.fr-p', fr), mo = $('.fr-m', fr), nom = $('.fr-n', fr), hero = $('.hero'), ap = $('.aper', hero), ici = -1, px = 0, but = 0, tour = 0, rx = 0, svg = $('.fr-l', fr), W, H, X = [], Y = [];
    function y(x) { var q = lim(x / W, 0, .9999) * (YF.length - 1), a = q | 0; return (YF[a] + (YF[a + 1] - YF[a]) * (q - a)) * H; }
    var YF = JSON.parse(fr.dataset.y);
    function taille() { W = svg.clientWidth; H = svg.clientHeight; pts.forEach(function (e, i) { X[i] = +e.dataset.x * W; e.style.left = X[i] + 'px'; e.style.top = y(X[i]) + 'px'; }); if (ici >= 0) but = X[ici]; }
    function va(i, fort) {
      if (i === ici) return; ici = i; but = X[i]; pts.forEach(function (e, k) { e.classList.toggle('on', k === i); }); var e = pts[i]; nom.innerHTML = e.dataset.h; nom.classList.remove('neuf'); void nom.offsetWidth; nom.classList.add('neuf');
      if (!fort) return; var n = new Image(); n.src = e.dataset.img; n.alt = ''; n.className = 'aper'; (n.decode ? n.decode() : Promise.resolve()).then(function () { if (ici !== i) return; $$('.aper', hero).forEach(function (a) { setTimeout(function () { a.remove(); }, 900); }); $('.vallee', hero).after(n); requestAnimationFrame(function () { requestAnimationFrame(function () { n.classList.add('la'); }); }); }).catch(function () {});
    }
    pts.forEach(function (e, i) { e.addEventListener('pointerenter', function (v) { if (v.pointerType === 'mouse') va(i, 1); }); e.addEventListener('focus', function () { va(i, 1); }); e.addEventListener('click', function (v) { if (ici !== i || !e.classList.contains('vu')) { if (matchMedia('(hover:none)').matches && !e.classList.contains('vu')) { v.preventDefault(); va(i, 1); } } pts.forEach(function (o) { o.classList.toggle('vu', o === e); }); }); });
    taille(); new ResizeObserver(taille).observe(svg); va(0); px = W < 700 ? X[0] : -80; var t1 = 0;
    tic(fr, function (t, dt) { if (!t1) t1 = t; var v = (but - px) * vers(4.2, dt); px += v; rx += v / 16; var a = y(px - 14), b = y(px + 14), s = v < -.15 ? -1 : v > .02 ? 1 : +mo.dataset.s || 1; mo.dataset.s = s; mo.style.transform = 'translate3d(' + px.toFixed(1) + 'px,' + ((a + b) / 2).toFixed(1) + 'px,0) rotate(' + Math.atan2(b - a, 28).toFixed(3) + 'rad) scaleX(' + s + ')'; });
  })();

  /* ---------- Touchétie : on tire la moto le long des six jours ---------- */
  var CARTE = {"j":[[[560,828],[569,822],[577,813],[583,806],[578,796],[572,787],[571,778],[583,778],[594,777],[601,770],[605,760],[605,750],[598,741],[597,731],[600,721],[602,710],[608,701],[609,692],[598,688],[588,686],[578,681],[583,672],[590,663],[591,652],[591,641],[592,631],[584,623],[582,614],[587,604],[592,595],[602,591],[613,587],[610,579],[600,573],[591,566],[594,557],[597,547],[600,536],[607,527],[607,517],[596,513],[587,507],[581,498],[571,493],[575,483],[582,474],[589,466],[586,457],[575,456],[566,450],[558,443],[554,434],[560,425],[568,417],[575,409],[575,398],[576,387],[583,382],[593,388],[602,395],[612,398],[619,390],[628,384],[635,375],[642,367],[650,361],[660,364],[670,361],[681,361],[687,354],[686,343],[685,332],[689,324],[699,329],[709,333],[720,331],[730,335],[738,331],[737,319],[736,308],[739,298],[749,303],[760,304],[770,300]],[[770,300],[759,301],[747,301],[737,304],[731,314],[721,318],[710,314],[699,314],[688,314],[676,316],[665,319],[655,324],[644,322],[632,322],[622,317],[611,314],[603,321],[594,328],[583,326],[571,325],[560,325],[549,322],[538,323],[531,332],[520,334],[509,337],[498,337],[486,334],[476,338],[465,341],[454,345],[445,352],[434,354],[424,348],[413,349],[405,357],[395,362],[405,357],[413,349],[424,348],[434,354],[445,352],[454,345],[465,341],[476,338],[486,334],[498,337],[509,337],[520,334],[531,332],[538,323],[549,322],[560,325],[571,325],[583,326],[594,328],[603,321],[611,314],[622,317],[632,322],[644,322],[655,324],[665,319],[676,316],[688,314],[699,314],[710,314],[721,318],[731,314],[737,304],[747,301],[759,301],[770,300]],[[770,300],[768,289],[769,278],[764,269],[753,265],[749,255],[744,244],[737,236],[733,225],[726,217],[715,219],[704,217],[696,209],[686,204],[676,198],[671,188],[660,188],[649,191],[638,189],[627,187],[617,183],[610,174],[600,172],[589,172],[577,170],[566,170],[555,171],[548,162],[541,154],[530,154],[519,156],[507,155],[496,156],[486,150],[476,146],[465,143],[454,141],[443,141],[433,146],[422,144],[416,135],[406,130],[395,129],[383,128],[372,128],[383,128],[395,129],[406,130],[416,135],[422,144],[433,146],[443,141],[454,141],[465,143],[476,146],[486,150],[496,156],[507,155],[519,156],[530,154],[541,154],[548,162],[555,171],[566,170],[577,170],[589,172],[600,172],[610,174],[617,183],[627,187],[638,189],[649,191],[660,188],[671,188],[676,198],[686,204],[696,209],[704,217],[715,219],[726,217],[733,225],[737,236],[744,244],[749,255],[753,265],[764,269],[769,278],[768,289],[770,300]],[[770,300],[760,304],[749,304],[747,313],[749,324],[744,333],[734,338],[726,344],[715,341],[705,336],[698,342],[699,353],[698,364],[690,371],[685,381],[675,381],[665,376],[656,379],[652,390],[644,396],[636,404],[631,414],[623,418],[614,412],[605,406],[594,404],[589,413],[582,422],[578,432],[572,440],[570,450],[572,460],[577,470],[586,475],[597,475],[608,477],[608,487],[603,497],[601,508],[608,517],[610,528],[619,534],[623,543],[624,553],[619,563],[615,573],[607,580],[604,590],[611,599],[618,607],[620,617],[611,622],[601,628],[593,634],[585,640],[583,651],[574,655],[563,655],[554,651],[546,643],[537,640],[532,650],[528,660],[519,666],[508,665],[498,669],[489,663],[482,654],[473,648],[466,655],[461,664],[451,668],[440,668],[431,674],[421,670],[414,661],[405,663],[400,672],[391,678],[383,685],[377,695],[368,691],[361,682],[354,673],[345,678],[336,684],[326,688],[319,697],[310,695],[300,690],[290,686],[279,684],[269,684],[262,693],[255,701],[247,698],[243,688],[237,679],[226,677],[217,670],[208,675],[200,683],[192,690],[186,681],[180,671],[170,668]],[[170,668],[177,677],[181,688],[191,693],[202,695],[212,702],[221,708],[232,712],[238,722],[242,733],[250,740],[261,741],[272,746],[282,751],[293,753],[304,755],[311,764],[316,774],[326,780],[337,782],[348,785],[359,788],[371,786],[381,790],[389,797],[400,802],[410,808],[421,812],[432,816],[443,815],[454,811],[464,814],[473,821],[485,823],[496,826],[507,830],[518,831],[528,826],[538,821],[549,825],[560,828]],[[560,828],[549,831],[540,836],[533,845],[524,852],[518,861],[511,870],[500,869],[490,865],[481,871],[472,879],[462,882],[453,888],[446,898],[436,901],[425,898],[415,895],[404,896],[393,900],[382,902],[372,906],[365,914],[358,924],[348,924],[338,918],[330,924],[336,925],[345,920],[354,927],[364,932],[375,933],[386,937],[396,942],[407,941],[416,934],[426,931],[437,934],[448,934],[459,933],[469,937],[479,933],[482,923],[486,912],[496,907],[504,900],[513,893],[524,891],[534,887],[537,876],[537,865],[539,855],[547,846],[553,837],[560,828]]]}, ca = $('.carte');
  if (ca) (function () {
    var plan = $('.plan', ca), mo = $('.c-moto', ca), dit = $('.c-dit', ca), cur = $('.c-cur', ca), tr = $$('.c-t', ca), li = $$('.jours>li'), prof = $('.prof'), pm = prof && $('.p-moto', prof), P = [], s = 0, but = 0, vit = 0, tire = false, touche = false, jour = -1, demo = 0, ALT = JSON.parse(ca.dataset.alt);
    CARTE.j.forEach(function (q, j) { q.forEach(function (c, i) { P.push([c[0], c[1], j + i / (q.length - 1)]); }); });
    var cum = [0]; for (var i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.max(.01, Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))); var LT = cum[cum.length - 1];
    function idx(s) { var a = 0, b = P.length - 1; while (b - a > 1) { var m = (a + b) >> 1; P[m][2] <= s ? a = m : b = m; } return a; }
    function pos(s) { s = lim(s, 0, 6); var a = idx(s), A = P[a], B = P[a + 1] || A, f = B[2] > A[2] ? (s - A[2]) / (B[2] - A[2]) : 0; return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, B[0] - A[0], B[1] - A[1]]; }
    function dessine() {
      var c = pos(s), k = plan.clientWidth / 1000; mo.style.transform = 'translate3d(' + (c[0] * k).toFixed(1) + 'px,' + (c[1] * k).toFixed(1) + 'px,0)'; if (Math.abs(c[2]) > .8) mo.style.setProperty('--s', c[2] < 0 ? -1 : 1);
      tr.forEach(function (e, j) { var o = lim(s - j, 0, 1); e.style.strokeDashoffset = (1 - o).toFixed(4); e.style.opacity = o <= 0 ? 0 : j === Math.min(5, Math.ceil(s) - 1) ? 1 : .55; }); cur.value = s; cur.style.setProperty('--v', (s / 6 * 100).toFixed(2) + '%');
      if (prof) { var q = lim(s / 3, 0, 1); prof.style.setProperty('--q', (q * 100).toFixed(2) + '%'); var z = q * 6, a = Math.min(5, z | 0); pm.style.left = 'clamp(31px,' + q * 100 + '%,calc(100% - 31px))'; pm.style.bottom = (ALT[a] + (ALT[a + 1] - ALT[a]) * (z - a)) + '%'; }
      var j = s < .02 ? 0 : Math.min(5, Math.ceil(s - .001) - 1); if (j !== jour) { jour = j; li.forEach(function (l, i) { l.classList.toggle('ici', i === j); l.classList.toggle('fait', i < j); }); dit.innerHTML = '<b>' + $('b', li[j]).textContent + '</b> ' + $('span', li[j]).firstChild.textContent; dit.classList.remove('neuf'); void dit.offsetWidth; dit.classList.add('neuf'); } ca.classList.toggle('fini', s > 5.9);
    }
    function vise(e) {   /* point du trajet le plus proche du doigt, sans sauter d'un jour à l'autre */
      var r = plan.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1000, y = (e.clientY - r.top) / r.height * 1000, c0 = cum[idx(but)], best = 1e9, bi = -1;
      for (var i = 0; i < P.length; i++) { var dl = cum[i] - c0; if (dl < -190 || dl > 230) continue; var d = Math.hypot(P[i][0] - x, P[i][1] - y) + (dl < 0 ? -dl * .10 : dl * .015); if (d < best) { best = d; bi = i; } } if (bi >= 0) but = P[bi][2];
    }
    plan.addEventListener('pointerdown', function (e) {
      touche = true; demo = 2; var r = plan.getBoundingClientRect(), c = pos(s), d = Math.hypot((e.clientX - r.left) - c[0] * r.width / 1000, (e.clientY - r.top) - c[1] * r.width / 1000);
      if (e.target.closest('.c-moto') || d < 46) { tire = true; plan.setPointerCapture(e.pointerId); ca.classList.add('tire'); e.preventDefault(); }
      else { var x = (e.clientX - r.left) / r.width * 1000, y = (e.clientY - r.top) / r.width * 1000, b = 60, bi = -1; P.forEach(function (q, i) { var v = Math.hypot(q[0] - x, q[1] - y) + Math.abs(q[2] - s) * .5; if (v < b) { b = v; bi = i; } }); if (bi >= 0) but = P[bi][2]; }
    });
    plan.addEventListener('pointermove', function (e) { if (tire) vise(e); }); ['pointerup', 'pointercancel'].forEach(function (n) { plan.addEventListener(n, function () { tire = false; ca.classList.remove('tire'); }); });
    mo.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    cur.addEventListener('input', function () { touche = true; demo = 2; but = s = +cur.value; dessine(); }); li.forEach(function (l, j) { l.addEventListener('click', function () { touche = true; demo = 2; but = j + 1; }); });
    dessine(); new ResizeObserver(dessine).observe(plan);
    tic(ca, function (t, dt) { if (!demo) { var r = plan.getBoundingClientRect(); if (r.top < innerHeight * .62 && r.bottom > innerHeight * .3) demo = 1; } if (demo === 1) { but = Math.min(1, but + dt * .42); if (but >= 1) { demo = 2; ca.classList.add('invite'); } } if (Math.abs(but - s) < .0004) return; s += lim((but - s) * vers(tire ? 16 : 5, dt), -dt * 2.6, dt * 2.6); if (Math.abs(but - s) < .0004) s = but; dessine(); });
  })();

  /* ---------- le soir : la nuit tombe sur leur moto garée, le phare s'allume et éclaire le bouton ---------- */
  var ph = $('.phare'), fin = $('.contact');
  if (ph) {
    var so = $('.soir', fin), sc = $('.scn', fin), prevu = false;
    new IntersectionObserver(function (l, o) { if (l[0].isIntersecting) { ph.classList.add('allume'); fin.classList.add('nuit'); o.disconnect(); } }, { threshold: .5 }).observe(so);
    addEventListener('scroll', function () { if (prevu) return; prevu = true; requestAnimationFrame(function () { prevu = false; var r = so.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) sc.style.transform = 'translate3d(0,' + ((lim((innerHeight - r.top) / (innerHeight + r.height), 0, 1) - .5) * 4).toFixed(2) + '%,0)'; }); }, { passive: true });
  }

  /* ---------- arrivées : seulement ce qui est encore sous l'écran ---------- */
  var arr = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('la'); arr.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
  $$('main .sec h2,main .dark h2,.rentband h2,.head p,.big li,.serv img,.duo>img,.rentband>img,.bleed img,.mosaic img,.facts p,.three>div,.who,.dep').forEach(function (e) {
    if (e.closest('.raid') || e.getBoundingClientRect().top < innerHeight) return; var f = [].indexOf.call(e.parentElement.children, e); if (/^(LI|P)$/.test(e.tagName)) e.style.setProperty('--d', Math.min(f, 6) * .06 + 's'); e.classList.add('av'); arr.observe(e);
  });
})();
