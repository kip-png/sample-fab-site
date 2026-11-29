/* ==========================================================================
   Redstone Custom Metalworks — Photorealistic Studio 3D Fabrication Assembly
   PMREM Studio HDRI reflections, beveled steel geometry, anisotropic brushed
   steel + bump maps, 3D stacked-dime TIG weld beads, threaded stainless bolts,
   CNC plasma torch sparks & Explode Assembly.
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

  // --- Renderer ---
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;

  var scene = new THREE.Scene();
  var darkBg = new THREE.Color(0x090b0f);
  var shopBg = new THREE.Color(0x1b212a);
  scene.background = darkBg.clone();
  scene.fog = new THREE.FogExp2(0x090b0f, 0.022);

  var camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 100);

  // --- PMREM Studio HDRI Environment Map ---
  function buildIndustrialEnv() {
    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x181f29);
    var overhead = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    overhead.position.set(0, 11, 0);
    overhead.rotation.x = Math.PI / 2;
    envScene.add(overhead);
    var warmBank = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd099, side: THREE.DoubleSide })
    );
    warmBank.position.set(12, 4, 9);
    warmBank.lookAt(0, 0, 0);
    envScene.add(warmBank);
    var coolBank = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 8),
      new THREE.MeshBasicMaterial({ color: 0x9ec6f0, side: THREE.DoubleSide })
    );
    coolBank.position.set(-12, 5, -7);
    coolBank.lookAt(0, 0, 0);
    envScene.add(coolBank);
    var rt = pmrem.fromScene(envScene, 0.03);
    pmrem.dispose();
    return rt.texture;
  }
  scene.environment = buildIndustrialEnv();

  // --- Lighting ---
  var hemi = new THREE.HemisphereLight(0xeef5ff, 0x2a323e, 0.85);
  scene.add(hemi);

  var keyLight = new THREE.DirectionalLight(0xfff4e4, 2.5);
  keyLight.position.set(9, 14, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -9;
  keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -9;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.radius = 2.5;
  scene.add(keyLight);

  var fillLight = new THREE.DirectionalLight(0xc2d8f0, 1.15);
  fillLight.position.set(-9, 8, 7);
  scene.add(fillLight);

  var arcLight = new THREE.PointLight(0xf59e0b, 0, 14);
  arcLight.position.set(0, 1.5, 0);
  scene.add(arcLight);

  // --- Procedural Brushed Steel PBR Maps ---
  function makeTex(w, h, fn) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  }

  var brushedColor = makeTex(512, 512, function (ctx, w, h) {
    ctx.fillStyle = '#9aa6b5';
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 320; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.11)' : 'rgba(20,26,35,0.10)';
      ctx.fillRect(0, (i * 17) % h, w, 1 + (i % 2));
    }
  });
  brushedColor.colorSpace = THREE.SRGBColorSpace;

  var brushedBump = makeTex(512, 512, function (ctx, w, h) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 ? '#c4c4c4' : '#424242';
      ctx.fillRect(0, (i * 13) % h, w, 1 + (i % 2));
    }
  });

  function makeBeveledPlate(w, h, d) {
    var shape = new THREE.Shape();
    var hw = w / 2, hd = d / 2, r = 0.06;
    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - r, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    shape.lineTo(hw, hd - r);
    shape.quadraticCurveTo(hw, hd, hw - r, hd);
    shape.lineTo(-hw + r, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    shape.lineTo(-hw, -hd + r);
    shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: h - 0.04,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2
    });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, (h - 0.04) / 2, 0);
    return geo;
  }

  // --- Scene Root & Heavy CNC Slat Table ---
  var root = new THREE.Group();
  scene.add(root);

  var floor = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshStandardMaterial({ color: 0x0d1016, roughness: 0.9, metalness: 0.08 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.78;
  floor.receiveShadow = true;
  root.add(floor);

  var tableGroup = new THREE.Group();
  tableGroup.position.y = -0.36;
  root.add(tableGroup);

  var tableFrame = new THREE.Mesh(
    new THREE.BoxGeometry(9.8, 0.42, 7.0),
    new THREE.MeshStandardMaterial({ color: 0x161b23, roughness: 0.72, metalness: 0.55 })
  );
  tableFrame.position.y = -0.22;
  tableFrame.receiveShadow = true;
  tableGroup.add(tableFrame);

  var slatMat = new THREE.MeshStandardMaterial({ color: 0x353e4b, roughness: 0.45, metalness: 0.78 });
  for (var s = -4.2; s <= 4.2; s += 0.56) {
    var slat = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 6.5), slatMat);
    slat.position.set(s, 0.04, 0);
    tableGroup.add(slat);
  }

  var rawColor = new THREE.Color(0xcbd6e2);
  var coatColor = new THREE.Color(0x282e38);
  var partMat = new THREE.MeshStandardMaterial({
    map: brushedColor,
    bumpMap: brushedBump,
    bumpScale: 0.014,
    color: rawColor.clone(),
    roughness: 0.28,
    metalness: 0.82
  });

  // --- Outer Scrap Skeleton ---
  var scrapGroup = new THREE.Group();
  root.add(scrapGroup);
  var scrapMat = new THREE.MeshStandardMaterial({
    map: brushedColor, bumpMap: brushedBump, bumpScale: 0.012,
    color: 0xa2b0bf, roughness: 0.36, metalness: 0.78
  });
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

  // --- Live CNC Plasma Torch Head & Sparks ---
  var torchGroup = new THREE.Group();
  var nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.055, 0.72, 20),
    new THREE.MeshStandardMaterial({ color: 0xe08438, roughness: 0.22, metalness: 0.9 })
  );
  nozzle.position.y = 0.56;
  torchGroup.add(nozzle);
  var gantryArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.95, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x222936, roughness: 0.45, metalness: 0.7 })
  );
  gantryArm.position.y = 1.28;
  torchGroup.add(gantryArm);
  var plasmaTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xffd27a })
  );
  plasmaTip.position.y = 0.16;
  torchGroup.add(plasmaTip);
  root.add(torchGroup);

  var sparks = [];
  var sparkGeo = new THREE.SphereGeometry(0.045, 6, 6);
  var sparkMat = new THREE.MeshBasicMaterial({ color: 0xffae2e });
  for (var spk = 0; spk < 20; spk++) {
    var sm = new THREE.Mesh(sparkGeo, sparkMat);
    torchGroup.add(sm);
    sparks.push({ mesh: sm, ang: (spk / 20) * Math.PI * 2, spd: 0.7 + (spk % 4) * 0.35, ph: (spk * 0.17) % 1 });
  }

  // --- Main Beveled Bracket Assembly ---
  var bracketGroup = new THREE.Group();
  root.add(bracketGroup);

  var basePlate = new THREE.Mesh(makeBeveledPlate(2.6, 0.16, 3.2), partMat);
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  bracketGroup.add(basePlate);

  var slotMat = new THREE.MeshBasicMaterial({ color: 0x06080b });
  [[-0.75, -1.0], [0.75, -1.0], [-0.75, 1.0], [0.75, 1.0]].forEach(function (pos) {
    var sl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.19, 20), slotMat);
    sl.position.set(pos[0], 0, pos[1]);
    bracketGroup.add(sl);
  });

  var leftPivot = new THREE.Group();
  leftPivot.position.set(-1.3, 0, 0);
  bracketGroup.add(leftPivot);
  var leftFlange = new THREE.Mesh(makeBeveledPlate(1.25, 0.16, 3.2), partMat);
  leftFlange.position.set(-0.625, 0, 0);
  leftFlange.castShadow = true;
  leftFlange.receiveShadow = true;
  leftPivot.add(leftFlange);

  var rightPivot = new THREE.Group();
  rightPivot.position.set(1.3, 0, 0);
  bracketGroup.add(rightPivot);
  var rightFlange = new THREE.Mesh(makeBeveledPlate(1.25, 0.16, 3.2), partMat);
  rightFlange.position.set(0.625, 0, 0);
  rightFlange.castShadow = true;
  rightFlange.receiveShadow = true;
  rightPivot.add(rightFlange);

  var gussetGroup = new THREE.Group();
  root.add(gussetGroup);

  var triShape = new THREE.Shape();
  triShape.moveTo(0, 0);
  triShape.lineTo(0.95, 0);
  triShape.lineTo(0, 0.95);
  triShape.closePath();
  var gusGeo = new THREE.ExtrudeGeometry(triShape, {
    depth: 0.12, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2
  });

  [[-1.22, -1.1, 1], [-1.22, 0.96, 1], [1.22, -1.1, -1], [1.22, 0.96, -1]].forEach(function (g) {
    var gm = new THREE.Mesh(gusGeo, partMat);
    gm.position.set(g[0], 0.09, g[1]);
    if (g[2] === -1) {
      gm.rotation.y = Math.PI;
      gm.position.z += 0.12;
    }
    gm.castShadow = true;
    gussetGroup.add(gm);
  });

  var collarSolid = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.86, 36), partMat);
  collarSolid.position.set(0, 0.51, 0);
  collarSolid.castShadow = true;
  gussetGroup.add(collarSolid);
  var collarChamfer = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.03, 12, 36), partMat);
  collarChamfer.rotation.x = Math.PI / 2;
  collarChamfer.position.set(0, 0.93, 0);
  gussetGroup.add(collarChamfer);
  var collarBore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 28), slotMat);
  collarBore.position.set(0, 0.51, 0);
  gussetGroup.add(collarBore);

  // True 3D Stacked-Dime Overlapping TIG Weld Beads
  var weldGroup = new THREE.Group();
  root.add(weldGroup);
  var weldMat = new THREE.MeshStandardMaterial({
    color: 0xe6ad52,
    emissive: 0x8a4808,
    emissiveIntensity: 0.25,
    roughness: 0.18,
    metalness: 0.94
  });
  var dimeGeo = new THREE.SphereGeometry(0.068, 12, 10);
  dimeGeo.scale(1.0, 0.65, 1.0);
  for (var a = 0; a < 28; a++) {
    var ang = (a / 28) * Math.PI * 2;
    var dm = new THREE.Mesh(dimeGeo, weldMat);
    dm.position.set(Math.cos(ang) * 0.57, 0.11, Math.sin(ang) * 0.57);
    weldGroup.add(dm);
  }
  [-1.21, 1.21].forEach(function (xPos) {
    for (var b = 0; b < 24; b++) {
      var bz = -1.46 + (b / 23) * 2.92;
      var bm = new THREE.Mesh(dimeGeo, weldMat);
      bm.position.set(xPos, 0.11, bz);
      weldGroup.add(bm);
    }
  });

  // Gleaming Stainless Grade-8 Hex Bolts, Washers & Shanks
  var boltGroup = new THREE.Group();
  root.add(boltGroup);
  var ssMat = new THREE.MeshStandardMaterial({ color: 0xf0f4f8, roughness: 0.16, metalness: 0.95 });
  [[-0.75, -1.0], [0.75, -1.0], [-0.75, 1.0], [0.75, 1.0]].forEach(function (pos) {
    var washer = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 24), ssMat);
    washer.position.set(pos[0], 0.10, pos[1]);
    boltGroup.add(washer);
    var head = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.14, 6), ssMat);
    head.position.set(pos[0], 0.19, pos[1]);
    head.castShadow = true;
    boltGroup.add(head);
    var shank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 16), ssMat);
    shank.position.set(pos[0], -0.06, pos[1]);
    boltGroup.add(shank);
  });

  // --- UI & Controls ---
  var uiNum = document.getElementById('fa-num');
  var uiSpec = document.getElementById('fa-spec');
  var uiTitle = document.getElementById('fa-title');
  var uiBody = document.getElementById('fa-body');
  var uiProg = document.getElementById('fa-prog');
  var explodeBtn = document.getElementById('fa-explode');
  var lightBtn = document.getElementById('fa-light');
  var dots = Array.from(document.querySelectorAll('[data-fa-step]'));

  var targetP = 0, currentP = reduceMotion ? 1 : 0;
  var exploded = false, explodeLerp = 0;
  var shopLight = false, lightLerp = 0;
  var activeIdx = -1, clock = 0;
  var dragActive = false, dragX = 0, dragY = 0, userAz = 0, userEl = 0;

  canvas.addEventListener('pointerdown', function (e) {
    dragActive = true; dragX = e.clientX; dragY = e.clientY;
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
    hemi.intensity = 0.85 + lightLerp * 0.75;
    keyLight.intensity = 2.5 + lightLerp * 0.75;

    if (uiProg) uiProg.style.transform = 'scaleX(' + currentP.toFixed(4) + ')';

    var scaled = currentP * 4;
    var idx = Math.min(STAGES.length - 1, Math.round(scaled));
    updateHUD(idx);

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

    var bendT = exploded ? 1 : Math.max(0, Math.min(1, scaled - 1));
    var bendAng = easeInOutCubic(bendT) * (Math.PI / 2);
    leftPivot.rotation.z = -bendAng;
    rightPivot.rotation.z = bendAng;
    leftPivot.position.x = -1.3 - explodeLerp * 0.9;
    rightPivot.position.x = 1.3 + explodeLerp * 0.9;

    var weldT = exploded ? 1 : Math.max(0, Math.min(1, scaled - 2));
    var ew = easeOutCubic(weldT);
    gussetGroup.visible = exploded || weldT > 0.01;
    gussetGroup.position.y = (1 - ew) * 2.4 + explodeLerp * 1.3;
    weldGroup.visible = exploded || weldT > 0.35;
    var wLocal = exploded ? 1 : Math.max(0, Math.min(1, (weldT - 0.35) / 0.65));
    weldGroup.scale.setScalar(Math.max(0.01, easeOutCubic(wLocal)));
    weldGroup.position.y = explodeLerp * 2.15;

    var coatT = exploded ? 1 : Math.max(0, Math.min(1, scaled - 3));
    var ec = easeInOutCubic(coatT);
    partMat.color.copy(rawColor).lerp(coatColor, ec);
    partMat.roughness = 0.28 + ec * 0.44;
    partMat.metalness = 0.82 - ec * 0.62;

    boltGroup.visible = exploded || coatT > 0.25;
    var bLocal = exploded ? 1 : Math.max(0, Math.min(1, (coatT - 0.25) / 0.75));
    boltGroup.position.y = (1 - easeOutCubic(bLocal)) * 2.0 + explodeLerp * 2.95;

    var seg = Math.min(STAGES.length - 2, Math.floor(currentP * (STAGES.length - 1)));
    var segT = currentP * (STAGES.length - 1) - seg;
    var cA = STAGES[seg].cam, cB = STAGES[seg + 1].cam;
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
