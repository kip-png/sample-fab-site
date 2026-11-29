/* ==========================================================================
   Redstone Custom Metalworks — Real-Time 3D Scroll-Fabricating Assembly
   Raw 1/4" A36 steel plate -> CNC Plasma Cut + Scrap Blast-Off -> 175-Ton
   Press-Brake 90-deg Live Bending -> Gussets + TIG Weld Beads -> Matte-Black
   Powder Coat + Stainless Hardware. Includes Explode Assembly + 360 Orbit.
   ========================================================================== */
(function () {
  'use strict';

  var runway = document.getElementById('fab-assembly');
  var canvas = document.getElementById('fab-canvas');
  if (!runway || !canvas || typeof window.THREE === 'undefined') return;

  var THREE = window.THREE;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var STAGES = [
    {
      num: '00',
      short: 'Raw Plate',
      spec: 'A36 Hot-Rolled Steel · 1/4" Plate Stock',
      title: 'Start with raw 1/4-inch mill plate.',
      body: 'Every custom bracket, skid, or equipment guard begins as full-sheet A36 mild steel, 6061 aluminum, or 304 stainless loaded onto our CNC slat table.',
      cam: { az: -0.58, el: 0.46, dist: 11.4, y: 0.4 }
    },
    {
      num: '01',
      short: 'Plasma Cut',
      spec: 'HD CNC Plasma · ±0.015" Repeatability',
      title: 'Cut clean. Drop the skeleton.',
      body: 'High-definition CNC plasma nests your DXF profile with clean bolt slots and minimal dross, dropping the outer scrap skeleton clear off the blank.',
      cam: { az: -0.22, el: 0.56, dist: 10.6, y: 0.5 }
    },
    {
      num: '02',
      short: 'Press Brake',
      spec: '175-Ton CNC Brake · Exact 90° Flanges',
      title: 'Folded square under 175 tons.',
      body: 'Multi-axis backgauges bend heavy mounting flanges smoothly to exact print angles so every bracket in a 50-piece batch bolts up identically.',
      cam: { az: 0.42, el: 0.40, dist: 9.8, y: 0.7 }
    },
    {
      num: '03',
      short: 'TIG Weld',
      spec: 'AWS D1.1 · Gussets & Stacked-Dime Beads',
      title: 'Gussets locked. TIG beads stacked.',
      body: 'Triangular load gussets and the heavy mounting collar lock into exact fixture alignment, joined with uniform heat-controlled TIG weld seams.',
      cam: { az: 0.78, el: 0.36, dist: 9.2, y: 0.85 }
    },
    {
      num: '04',
      short: 'Powder Coat',
      spec: 'Media Blast + Matte-Black Coat + Grade-8 Hardware',
      title: 'Blasted, coated, ready to bolt on.',
      body: 'In-house sandblasting and textured matte-black industrial powder coat seal the steel for outdoor Huntsville weather, fitted with stainless hardware.',
      cam: { az: -0.46, el: 0.34, dist: 9.8, y: 0.8 }
    }
  ];

  // --- Renderer & Scene ---
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  var scene = new THREE.Scene();
  var darkBg = new THREE.Color(0x090b0f);
  var shopBg = new THREE.Color(0x181d25);
  scene.background = darkBg.clone();
  scene.fog = new THREE.FogExp2(0x090b0f, 0.025);

  var camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100);

  // --- Industrial Studio Lighting (bright softbox fills so steel & stainless gleam without black reflections) ---
  var hemi = new THREE.HemisphereLight(0xeef5ff, 0x3b4554, 1.45);
  scene.add(hemi);

  var keyLight = new THREE.DirectionalLight(0xfff4e4, 2.8);
  keyLight.position.set(8, 13, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 35;
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  scene.add(keyLight);

  var fillLight = new THREE.DirectionalLight(0xc2d8f0, 1.75);
  fillLight.position.set(-9, 8, 7);
  scene.add(fillLight);

  var rimLight = new THREE.DirectionalLight(0xf6c58f, 1.35);
  rimLight.position.set(-5, 6, -10);
  scene.add(rimLight);

  var arcLight = new THREE.PointLight(0xf59e0b, 0, 14);
  arcLight.position.set(0, 1.5, 0);
  scene.add(arcLight);

  // --- Procedural Brushed Steel & Powder Coat Textures ---
  function makeTex(w, h, fn) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  var rawSteelTex = makeTex(256, 256, function (ctx, w, h) {
    ctx.fillStyle = '#9aa8b8';
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 140; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(25,32,42,0.10)';
      ctx.fillRect(0, (i * 19) % h, w, 1 + (i % 3));
    }
  });

  // --- Scene Root & CNC Plasma Slat Table ---
  var root = new THREE.Group();
  scene.add(root);

  var tableGroup = new THREE.Group();
  tableGroup.position.y = -0.36;
  root.add(tableGroup);

  var tableBase = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.35, 6.8),
    new THREE.MeshStandardMaterial({ color: 0x12161d, roughness: 0.85, metalness: 0.4 })
  );
  tableBase.position.y = -0.25;
  tableBase.receiveShadow = true;
  tableGroup.add(tableBase);

  var slatMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.6, metalness: 0.7 });
  for (var s = -4.2; s <= 4.2; s += 0.6) {
    var slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 6.4), slatMat);
    slat.position.set(s, 0.02, 0);
    tableGroup.add(slat);
  }

  // --- Part Materials (raw steel smoothly transitions to matte-black powder coat) ---
  var rawColor = new THREE.Color(0xc2cfdd);
  var coatColor = new THREE.Color(0x363e4a);
  var partMat = new THREE.MeshStandardMaterial({
    map: rawSteelTex,
    color: rawColor.clone(),
    roughness: 0.42,
    metalness: 0.36
  });

  // --- Outer Scrap Skeleton (4 breakaway pieces that blast away during Stage 01 Plasma Cut!) ---
  var scrapGroup = new THREE.Group();
  root.add(scrapGroup);
  var scrapMat = new THREE.MeshStandardMaterial({ map: rawSteelTex, color: 0x93a1b2, roughness: 0.48, metalness: 0.34 });
  var scrapPieces = [];
  var scrapSpecs = [
    { w: 7.4, d: 1.0, x: 0, z: -2.15, vx: 0, vy: 2.2, vz: -3.8, rx: -1.4, rz: 0.3 },
    { w: 7.4, d: 1.0, x: 0, z: 2.15, vx: 0, vy: 2.0, vz: 3.8, rx: 1.5, rz: -0.2 },
    { w: 1.15, d: 3.3, x: -3.12, z: 0, vx: -4.2, vy: 2.4, vz: 0.4, rx: 0.3, rz: 1.8 },
    { w: 1.15, d: 3.3, x: 3.12, z: 0, vx: 4.2, vy: 2.4, vz: -0.4, rx: -0.3, rz: -1.8 }
  ];
  scrapSpecs.forEach(function (sp) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(sp.w, 0.16, sp.d), scrapMat);
    m.position.set(sp.x, 0, sp.z);
    m.castShadow = true;
    scrapGroup.add(m);
    scrapPieces.push({ mesh: m, spec: sp });
  });

  // --- Live CNC Plasma Torch Head & Spark Particles ---
  var torchGroup = new THREE.Group();
  var nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.06, 0.7, 16),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.85 })
  );
  nozzle.position.y = 0.55;
  torchGroup.add(nozzle);
  var gantryArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.9, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x1f2530, roughness: 0.5, metalness: 0.6 })
  );
  gantryArm.position.y = 1.25;
  torchGroup.add(gantryArm);
  var plasmaTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffc864 })
  );
  plasmaTip.position.y = 0.16;
  torchGroup.add(plasmaTip);
  root.add(torchGroup);

  var sparks = [];
  var sparkGeo = new THREE.SphereGeometry(0.04, 6, 6);
  var sparkMat = new THREE.MeshBasicMaterial({ color: 0xffaa2b });
  for (var spk = 0; spk < 18; spk++) {
    var sm = new THREE.Mesh(sparkGeo, sparkMat);
    torchGroup.add(sm);
    sparks.push({ mesh: sm, ang: (spk / 18) * Math.PI * 2, spd: 0.7 + (spk % 4) * 0.35, ph: (spk * 0.17) % 1 });
  }

  // --- Main Heavy Structural Bracket Assembly ---
  var bracketGroup = new THREE.Group();
  root.add(bracketGroup);

  // Center Base Plate (with dark recessed mounting slots)
  var basePlate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 3.2), partMat);
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  bracketGroup.add(basePlate);

  var slotMat = new THREE.MeshBasicMaterial({ color: 0x07090c });
  [[-0.75, -1.0], [0.75, -1.0], [-0.75, 1.0], [0.75, 1.0]].forEach(function (pos) {
    var sl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 16), slotMat);
    sl.position.set(pos[0], 0, pos[1]);
    bracketGroup.add(sl);
  });

  // Left & Right Hinge Pivots for Live 175-Ton Press-Brake Bending (0 -> 90 deg!)
  var leftPivot = new THREE.Group();
  leftPivot.position.set(-1.3, 0, 0);
  bracketGroup.add(leftPivot);
  var leftFlange = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 3.2), partMat);
  leftFlange.position.set(-0.625, 0, 0);
  leftFlange.castShadow = true;
  leftFlange.receiveShadow = true;
  leftPivot.add(leftFlange);

  var rightPivot = new THREE.Group();
  rightPivot.position.set(1.3, 0, 0);
  bracketGroup.add(rightPivot);
  var rightFlange = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 3.2), partMat);
  rightFlange.position.set(0.625, 0, 0);
  rightFlange.castShadow = true;
  rightFlange.receiveShadow = true;
  rightPivot.add(rightFlange);

  // Reinforcement Triangular Gussets + Top Saddle Collar (Stage 03)
  var gussetGroup = new THREE.Group();
  root.add(gussetGroup);

  var triShape = new THREE.Shape();
  triShape.moveTo(0, 0);
  triShape.lineTo(0.95, 0);
  triShape.lineTo(0, 0.95);
  triShape.closePath();
  var gusGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.14, bevelEnabled: false });

  [[-1.22, -1.1, 1], [-1.22, 0.96, 1], [1.22, -1.1, -1], [1.22, 0.96, -1]].forEach(function (g) {
    var gm = new THREE.Mesh(gusGeo, partMat);
    gm.position.set(g[0], 0.08, g[1]);
    if (g[2] === -1) {
      gm.rotation.y = Math.PI;
      gm.position.z += 0.14;
    }
    gm.castShadow = true;
    gussetGroup.add(gm);
  });

  // Heavy Top Mounting Collar Tube
  var collar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.85, 28, 1, true), partMat);
  collar.material = partMat;
  collar.position.set(0, 0.5, 0);
  var collarSolid = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.85, 28), partMat);
  collarSolid.position.set(0, 0.5, 0);
  collarSolid.castShadow = true;
  gussetGroup.add(collarSolid);
  var collarBore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.88, 24), slotMat);
  collarBore.position.set(0, 0.5, 0);
  gussetGroup.add(collarBore);

  // Glowing Metallic TIG Weld Seams (stacked-dime amber/gold beads!)
  var weldGroup = new THREE.Group();
  root.add(weldGroup);
  var weldMat = new THREE.MeshStandardMaterial({
    color: 0xdba04b,
    emissive: 0xc26a12,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.92
  });
  // Circular TIG weld ring around collar base
  var collarWeld = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 12, 32), weldMat);
  collarWeld.rotation.x = Math.PI / 2;
  collarWeld.position.set(0, 0.11, 0);
  weldGroup.add(collarWeld);
  // Linear TIG weld beads along inner flange corners
  [-1.21, 1.21].forEach(function (xPos) {
    var seam = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.1, 12), weldMat);
    seam.rotation.x = Math.PI / 2;
    seam.position.set(xPos, 0.11, 0);
    weldGroup.add(seam);
  });

  // Stainless Grade-8 Mounting Bolts & Washers (Stage 04)
  var boltGroup = new THREE.Group();
  root.add(boltGroup);
  var ssMat = new THREE.MeshStandardMaterial({ color: 0xeaf1f8, roughness: 0.28, metalness: 0.45 });
  [[-0.75, -1.0], [0.75, -1.0], [-0.75, 1.0], [0.75, 1.0]].forEach(function (pos) {
    var washer = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 20), ssMat);
    washer.position.set(pos[0], 0.10, pos[1]);
    boltGroup.add(washer);
    var head = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 6), ssMat);
    head.position.set(pos[0], 0.19, pos[1]);
    head.castShadow = true;
    boltGroup.add(head);
  });

  // --- UI & Interaction ---
  var uiNum = document.getElementById('fa-num');
  var uiSpec = document.getElementById('fa-spec');
  var uiTitle = document.getElementById('fa-title');
  var uiBody = document.getElementById('fa-body');
  var uiProg = document.getElementById('fa-prog');
  var explodeBtn = document.getElementById('fa-explode');
  var lightBtn = document.getElementById('fa-light');
  var dots = Array.from(document.querySelectorAll('[data-fa-step]'));

  var targetP = 0;
  var currentP = reduceMotion ? 1 : 0;
  var exploded = false;
  var explodeLerp = 0;
  var shopLight = false;
  var lightLerp = 0;
  var activeIdx = -1;
  var clock = 0;

  var dragActive = false, dragX = 0, dragY = 0;
  var userAz = 0, userEl = 0;

  canvas.addEventListener('pointerdown', function (e) {
    dragActive = true;
    dragX = e.clientX; dragY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!dragActive) return;
    userAz -= (e.clientX - dragX) * 0.0065;
    userEl = Math.max(-0.2, Math.min(0.45, userEl + (e.clientY - dragY) * 0.004));
    dragX = e.clientX; dragY = e.clientY;
  });
  canvas.addEventListener('pointerup', function () { dragActive = false; });
  canvas.addEventListener('pointercancel', function () { dragActive = false; });

  if (explodeBtn) {
    explodeBtn.addEventListener('click', function () {
      exploded = !exploded;
      explodeBtn.setAttribute('aria-pressed', String(exploded));
      explodeBtn.textContent = exploded ? 'Assemble Part' : 'Explode Assembly';
    });
  }
  if (lightBtn) {
    lightBtn.addEventListener('click', function () {
      shopLight = !shopLight;
      lightBtn.setAttribute('aria-pressed', String(shopLight));
      lightBtn.textContent = shopLight ? 'Dark Studio' : 'Shop Light';
    });
  }

  dots.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var idx = Number(btn.dataset.faStep || 0);
      var rect = runway.getBoundingClientRect();
      var startY = window.scrollY + rect.top;
      var travel = Math.max(runway.offsetHeight - window.innerHeight, 1);
      window.scrollTo({ top: startY + (idx / (STAGES.length - 1)) * travel, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  function updateScrollTarget() {
    var rect = runway.getBoundingClientRect();
    var travel = Math.max(runway.offsetHeight - window.innerHeight, 1);
    targetP = Math.max(0, Math.min(1, -rect.top / travel));
  }
  window.addEventListener('scroll', updateScrollTarget, { passive: true });
  updateScrollTarget();

  function resize() {
    var rect = canvas.parentElement.getBoundingClientRect();
    var w = Math.max(300, Math.floor(rect.width));
    var h = Math.max(300, Math.floor(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function updateHUD(idx) {
    if (idx === activeIdx) return;
    activeIdx = idx;
    var st = STAGES[idx];
    if (uiNum) uiNum.textContent = st.num + ' / 04';
    if (uiSpec) uiSpec.textContent = st.spec;
    if (uiTitle) uiTitle.textContent = st.title;
    if (uiBody) uiBody.textContent = st.body;
    dots.forEach(function (d, i) { d.setAttribute('aria-current', i === idx ? 'step' : 'false'); });
  }

  function animate() {
    requestAnimationFrame(animate);
    clock += 0.025;

    currentP = reduceMotion ? targetP : (currentP + (targetP - currentP) * 0.1);
    explodeLerp += ((exploded ? 1 : 0) - explodeLerp) * 0.1;
    lightLerp += ((shopLight ? 1 : 0) - lightLerp) * 0.08;

    scene.background.copy(darkBg).lerp(shopBg, lightLerp);
    scene.fog.color.copy(scene.background);
    hemi.intensity = 0.8 + lightLerp * 0.8;
    keyLight.intensity = 2.2 + lightLerp * 0.85;

    if (uiProg) uiProg.style.transform = 'scaleX(' + currentP.toFixed(4) + ')';

    var scaled = currentP * 4;
    var idx = Math.min(STAGES.length - 1, Math.round(scaled));
    updateHUD(idx);

    // Stage 0 -> 1: Plasma Torch Cut + Scrap Skeleton Blast-Off!
    var cutT = Math.max(0, Math.min(1, scaled));
    var showTorch = !exploded && cutT > 0.04 && cutT < 0.96;
    torchGroup.visible = showTorch;
    if (showTorch) {
      var perim = cutT * Math.PI * 2;
      torchGroup.position.set(Math.cos(perim) * 2.5, 0, Math.sin(perim) * 1.6);
      arcLight.position.set(torchGroup.position.x, 0.8, torchGroup.position.z);
      arcLight.intensity = 3.2 + Math.sin(clock * 12) * 0.8;
      for (var k = 0; k < sparks.length; k++) {
        var sp = sparks[k];
        var st = (sp.ph + clock * sp.spd) % 1;
        sp.mesh.position.set(Math.cos(sp.ang) * st * 1.4, 0.18 + st * 0.7 - st * st * 1.2, Math.sin(sp.ang) * st * 1.4);
        sp.mesh.scale.setScalar(Math.max(0.01, 1 - st));
      }
    } else {
      arcLight.intensity = 0;
    }

    var scrapT = Math.max(0, Math.min(1, (scaled - 0.35) / 0.65));
    scrapGroup.visible = !exploded && scrapT < 0.98;
    if (scrapGroup.visible) {
      var es = scrapT * scrapT;
      var sc = Math.max(0.01, 1 - scrapT * 0.9);
      scrapPieces.forEach(function (p) {
        p.mesh.position.set(p.spec.x + p.spec.vx * es, p.spec.vy * es, p.spec.z + p.spec.vz * es);
        p.mesh.rotation.set(p.spec.rx * es, 0, p.spec.rz * es);
        p.mesh.scale.setScalar(sc);
      });
    }

    // Stage 1 -> 2: Live 175-Ton Press-Brake 90-Degree Flange Folding!
    var bendT = exploded ? 1 : Math.max(0, Math.min(1, scaled - 1));
    var bendAng = easeInOutCubic(bendT) * (Math.PI / 2);
    leftPivot.rotation.z = -bendAng;
    rightPivot.rotation.z = bendAng;
    leftPivot.position.x = -1.3 - explodeLerp * 0.9;
    rightPivot.position.x = 1.3 + explodeLerp * 0.9;

    // Stage 2 -> 3: Reinforcement Gussets + TIG Weld Beads
    var weldT = exploded ? 1 : Math.max(0, Math.min(1, scaled - 2));
    var ew = easeOutCubic(weldT);
    gussetGroup.visible = exploded || weldT > 0.01;
    gussetGroup.position.y = (1 - ew) * 2.4 + explodeLerp * 1.3;
    weldGroup.visible = exploded || weldT > 0.35;
    var wLocal = exploded ? 1 : Math.max(0, Math.min(1, (weldT - 0.35) / 0.65));
    weldGroup.scale.setScalar(Math.max(0.01, easeOutCubic(wLocal)));
    weldGroup.position.y = explodeLerp * 2.15;

    // Stage 3 -> 4: Matte-Black Powder Coat Transition + Stainless Grade-8 Bolts
    var coatT = exploded ? 1 : Math.max(0, Math.min(1, scaled - 3));
    var ec = easeInOutCubic(coatT);
    partMat.color.copy(rawColor).lerp(coatColor, ec);
    partMat.roughness = 0.42 + ec * 0.36;
    partMat.metalness = 0.36 - ec * 0.20;

    boltGroup.visible = exploded || coatT > 0.25;
    var bLocal = exploded ? 1 : Math.max(0, Math.min(1, (coatT - 0.25) / 0.75));
    boltGroup.position.y = (1 - easeOutCubic(bLocal)) * 2.0 + explodeLerp * 2.95;

    // Camera orbit interpolation
    var seg = Math.min(STAGES.length - 2, Math.floor(currentP * (STAGES.length - 1)));
    var segT = currentP * (STAGES.length - 1) - seg;
    var cA = STAGES[seg].cam;
    var cB = STAGES[seg + 1].cam;
    var az = cA.az + (cB.az - cA.az) * segT + userAz;
    var el = cA.el + (cB.el - cA.el) * segT + userEl;
    var dist = (cA.dist + (cB.dist - cA.dist) * segT) + explodeLerp * 2.6;
    var lookY = (cA.y + (cB.y - cA.y) * segT) + explodeLerp * 0.8;

    camera.position.set(
      Math.sin(az) * Math.cos(el) * dist,
      Math.sin(el) * dist + 0.8,
      Math.cos(az) * Math.cos(el) * dist
    );
    camera.lookAt(0, lookY, 0);

    renderer.render(scene, camera);
  }

  animate();
})();
