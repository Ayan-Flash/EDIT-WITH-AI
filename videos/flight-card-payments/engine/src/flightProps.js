import * as THREE from 'three';
import { materials } from './materials.js';
import { rng } from './textures.js';

const shadow = (o) => {
  o.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return o;
};

export function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- 1. Commercial Passenger Airplane ----------
export function airplane() {
  const g = new THREE.Group();
  const whitePaint = new THREE.MeshPhysicalMaterial({
    color: 0xf6f7fb,
    roughness: 0.25,
    metalness: 0.15,
    clearcoat: 0.85,
  });
  const violetPaint = new THREE.MeshPhysicalMaterial({
    color: 0x6d28d9,
    roughness: 0.3,
    metalness: 0.2,
    clearcoat: 0.6,
  });
  const metalMat = materials().steelBright;
  const darkGlass = new THREE.MeshPhysicalMaterial({
    color: 0x111827,
    roughness: 0.08,
    metalness: 0.6,
    clearcoat: 1.0,
  });
  const winGlow = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.6,
  });

  // Fuselage profile along +Y then rotated to point along +Z
  const pts = [
    [0.0, 2.3],
    [0.14, 2.15],
    [0.29, 1.85],
    [0.36, 1.4],
    [0.36, -1.2],
    [0.24, -1.9],
    [0.08, -2.35],
    [0.0, -2.42],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const fuseGeo = new THREE.LatheGeometry(pts, 40);
  fuseGeo.rotateX(Math.PI / 2);
  const fuse = new THREE.Mesh(fuseGeo, whitePaint);
  g.add(fuse);

  // Cockpit windshield visor (centered symmetrically along +Z nose)
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 24, 16, -0.75, 1.5, 0.75, 0.44),
    darkGlass,
  );
  visor.position.set(0, 0.08, 1.72);
  visor.rotation.set(0.22, Math.PI / 2, 0);
  g.add(visor);

  // Cabin windows along both sides (flush on mid-fuselage)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.045, 0.042), winGlow);
      w.position.set(side * 0.342, 0.09, 1.0 - i * 0.19);
      g.add(w);
    }
  }

  // Swept main wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.48);
  wingShape.lineTo(2.15, -0.45);
  wingShape.lineTo(2.15, -0.72);
  wingShape.lineTo(0, -0.35);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  wingGeo.rotateX(-Math.PI / 2);
  for (const s of [1, -1]) {
    const w = new THREE.Mesh(wingGeo, whitePaint);
    w.scale.x = s;
    w.position.set(s * 0.26, -0.14, 0.1);
    w.rotation.z = s * 0.07; // dihedral
    g.add(w);

    // Turbofan engine pod
    const pod = new THREE.Group();
    pod.position.set(s * 0.92, -0.18, 0.22);
    const cowling = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.135, 0.56, 24),
      whitePaint,
    );
    cowling.rotation.x = Math.PI / 2;
    pod.add(cowling);
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(0.142, 0.022, 12, 24),
      metalMat,
    );
    lip.position.z = 0.27;
    pod.add(lip);
    const fan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.04, 20),
      darkGlass,
    );
    fan.rotation.x = Math.PI / 2;
    fan.position.z = 0.22;
    pod.add(fan);
    g.add(pod);
  }

  // Vertical tail fin (Hyper Violet accent)
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(0.85, 0);
  tailShape.lineTo(0.35, 0.92);
  tailShape.lineTo(-0.08, 0.92);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  tailGeo.rotateY(-Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, violetPaint);
  tail.position.set(0.02, 0.22, -1.45);
  g.add(tail);

  // Horizontal tail stabilizers
  const hShape = new THREE.Shape();
  hShape.moveTo(0, 0.18);
  hShape.lineTo(0.82, -0.25);
  hShape.lineTo(0.82, -0.4);
  hShape.lineTo(0, -0.15);
  hShape.closePath();
  const hGeo = new THREE.ExtrudeGeometry(hShape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.01,
  });
  hGeo.rotateX(-Math.PI / 2);
  for (const s of [1, -1]) {
    const hs = new THREE.Mesh(hGeo, whitePaint);
    hs.scale.x = s;
    hs.position.set(s * 0.08, 0.12, -1.9);
    g.add(hs);
  }

  return shadow(g);
}

// ---------- 2. Seeded 3D Cloud Field ----------
export function cloudLayer(seed = 17, count = 22) {
  const r = rng(seed);
  const g = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
  });
  for (let i = 0; i < count; i++) {
    const c = new THREE.Group();
    const puffs = 3 + Math.floor(r() * 4);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.45 + r() * 0.55, 16, 12),
        cloudMat,
      );
      m.position.set((r() - 0.5) * 1.4, (r() - 0.5) * 0.28, (r() - 0.5) * 0.9);
      m.scale.set(1.3, 0.65, 1.0);
      c.add(m);
    }
    c.position.set((r() - 0.5) * 18, -1.6 - r() * 1.6, -24 + r() * 34);
    g.add(c);
  }
  return g;
}

// ---------- 3. Broken No-WiFi 3D Symbol ----------
export function noWifiIcon() {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  for (const rad of [0.16, 0.28, 0.4]) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(rad, 0.025, 10, 24, Math.PI * 0.68),
      red,
    );
    arc.rotation.z = Math.PI * 0.16;
    g.add(arc);
  }
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), red);
  dot.position.y = -0.02;
  g.add(dot);
  const slash = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.045, 0.045), red);
  slash.position.y = 0.16;
  slash.rotation.z = -0.68;
  g.add(slash);
  return g;
}

// ---------- 4. 3D Credit / Debit Card with Openable EMV Chip ----------
export function paymentCard(kind = 'credit') {
  const isCredit = kind === 'credit';
  const g = new THREE.Group();

  const W = 0.44, H = 0.275, D = 0.012;
  const shape = roundedRect(W, H, 0.022);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: D,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -D / 2);

  const [c, ctx] = makeCanvas(512, 320);
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  if (isCredit) {
    grad.addColorStop(0, '#1e192e');
    grad.addColorStop(1, '#5b21b6');
  } else {
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#0f766e');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.arc(430, 80, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px sans-serif';
  ctx.fillText(isCredit ? 'CREDIT CARD' : 'DEBIT CARD', 36, 56);

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '600 22px monospace';
  ctx.fillText(isCredit ? 'OFFLINE FLOOR OK' : 'ONLINE AUTH REQ', 36, 265);
  ctx.fillText('••••  4821', 340, 265);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: isCredit ? 0x2e1f4d : 0x13383c,
    roughness: 0.28,
    metalness: 0.35,
    clearcoat: 0.75,
  });
  const cardMesh = new THREE.Mesh(geo, bodyMat);
  g.add(cardMesh);

  // Crisp front artwork decal slightly offset on +Z
  const frontMat = new THREE.MeshPhysicalMaterial({
    map: canvasTex(c),
    roughness: 0.22,
    metalness: 0.2,
    clearcoat: 0.85,
  });
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.96, H * 0.94), frontMat);
  frontFace.position.z = D / 2 + 0.003;
  g.add(frontFace);

  // 3D Gold EMV Chip (hinged cover + glowing interior certificate/limit)
  const chipGroup = new THREE.Group();
  chipGroup.position.set(-0.115, 0.015, D / 2 + 0.004);
  g.add(chipGroup);

  const [cc, cctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#eab308';
  cctx.fillRect(0, 0, 256, 256);
  cctx.strokeStyle = '#713f12';
  cctx.lineWidth = 8;
  cctx.strokeRect(20, 20, 216, 216);
  cctx.beginPath();
  cctx.moveTo(92, 20); cctx.lineTo(92, 236);
  cctx.moveTo(164, 20); cctx.lineTo(164, 236);
  cctx.moveTo(20, 92); cctx.lineTo(92, 92);
  cctx.moveTo(164, 92); cctx.lineTo(236, 92);
  cctx.moveTo(20, 164); cctx.lineTo(92, 164);
  cctx.moveTo(164, 164); cctx.lineTo(236, 164);
  cctx.stroke();

  const goldMat = new THREE.MeshPhysicalMaterial({
    map: canvasTex(cc),
    color: 0xfacc15,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.6,
  });

  // Recessed dark cavity + labeled glowing Cert & Limit bars inside the chip
  const cavity = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.056, 0.005),
    new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.5 }),
  );
  cavity.position.z = 0.001;
  chipGroup.add(cavity);

  const makeSlabTex = (label, bg, fg) => {
    const [sc, sctx] = makeCanvas(256, 96);
    sctx.fillStyle = bg;
    sctx.fillRect(0, 0, 256, 96);
    sctx.fillStyle = fg;
    sctx.font = '700 32px sans-serif';
    sctx.textAlign = 'center';
    sctx.fillText(label, 128, 60);
    return canvasTex(sc);
  };

  const certTex = makeSlabTex('BANK CERT ✓', '#0d9488', '#ffffff');
  const certMat = new THREE.MeshStandardMaterial({
    map: certTex,
    emissiveMap: certTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.65,
  });
  const certSlab = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.019, 0.004), certMat);
  certSlab.position.set(0, 0.012, 0.0045);
  chipGroup.add(certSlab);

  const limitTex = makeSlabTex('OFFLINE LIMIT', '#6d28d9', '#ffffff');
  const limitMat = new THREE.MeshStandardMaterial({
    map: limitTex,
    emissiveMap: limitTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.65,
  });
  const limitBar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.019, 0.004), limitMat);
  limitBar.position.set(0, -0.012, 0.0045);
  chipGroup.add(limitBar);

  // Hinged gold cover pivoting along its top edge
  const chipCover = new THREE.Group();
  chipCover.position.set(0, 0.028, 0.005);
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.056, 0.005), goldMat);
  lidMesh.position.y = -0.028;
  chipCover.add(lidMesh);
  chipGroup.add(chipCover);

  g.chipGroup = chipGroup;
  g.chipCover = chipCover;
  g.certSlab = certSlab;
  g.limitBar = limitBar;
  return shadow(g);
}

// ---------- 5. 3D Handheld POS Payment Terminal ----------
export function posTerminal() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1f2430,
    roughness: 0.42,
    metalness: 0.25,
    clearcoat: 0.3,
  });
  const shape = roundedRect(0.26, 0.48, 0.028);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -0.0375);
  const shell = new THREE.Mesh(geo, bodyMat);
  g.add(shell);

  // Top NFC reader bump
  const nfcPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.065, 0.088),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35 }),
  );
  nfcPad.position.set(0, 0.23, 0.008);
  g.add(nfcPad);

  // Updatable OLED screen
  const [sc, sctx] = makeCanvas(512, 384);
  const tex = canvasTex(sc);
  const scrMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.55,
    roughness: 0.15,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.16), scrMat);
  screen.position.set(0, 0.095, 0.0485);
  g.add(screen);

  function setScreen(title, sub = '', mode = 'neutral') {
    const bg =
      mode === 'ok' ? '#064e3b' : mode === 'err' ? '#7f1d1d' : mode === 'violet' ? '#2e1065' : '#0f172a';
    const accent =
      mode === 'ok' ? '#34d399' : mode === 'err' ? '#fca5a5' : mode === 'violet' ? '#c4b5fd' : '#38bdf8';
    sctx.fillStyle = bg;
    sctx.fillRect(0, 0, 512, 384);
    sctx.strokeStyle = accent;
    sctx.lineWidth = 10;
    sctx.strokeRect(16, 16, 480, 352);
    sctx.fillStyle = accent;
    sctx.font = '700 44px sans-serif';
    sctx.textAlign = 'center';
    sctx.fillText(title, 256, 172);
    sctx.fillStyle = '#f8fafc';
    sctx.font = '600 28px monospace';
    sctx.fillText(sub, 256, 240);
    tex.needsUpdate = true;
  }
  setScreen('TAP CARD', 'OFFLINE MODE', 'neutral');

  // Tactile numeric keypad buttons
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 });
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.032, 0.012), keyMat);
      btn.position.set((c - 1) * 0.066, -0.04 - r * 0.046, 0.048);
      g.add(btn);
    }
  }

  g.setScreen = setScreen;
  return shadow(g);
}

// ---------- 6. 3D Bank Tower ----------
export function bankBuilding() {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
  const darkSlate = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.3 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.5, clearcoat: 0.9 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.9), darkSlate);
  base.position.y = 0.07;
  g.add(base);

  const core = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.72), glass);
  core.position.y = 0.66;
  g.add(core);

  for (let i = 0; i < 4; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.05, 16), stone);
    col.position.set(-0.42 + i * 0.28, 0.66, 0.39);
    g.add(col);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 0.88), stone);
  roof.position.y = 1.25;
  g.add(roof);

  // Glowing BANK header sign
  const [c, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#1e192e';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#c4b5fd';
  ctx.font = '700 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BANK', 128, 66);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.65, 0.24),
    new THREE.MeshStandardMaterial({ map: canvasTex(c), emissiveMap: canvasTex(c), emissive: 0xffffff, emissiveIntensity: 0.35 }),
  );
  sign.position.set(0, 1.44, 0.35);
  g.add(sign);

  return shadow(g);
}

// ---------- 7. 3D Airport Cell Tower ----------
export function cellTower() {
  const g = new THREE.Group();
  const steel = materials().steelBright;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.12, 1.65, 8), steel);
  mast.position.y = 0.825;
  g.add(mast);

  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: 0x0d9488, emissive: 0x14b8a6, emissiveIntensity: 0.7 }),
  );
  ring.position.y = 1.5;
  g.add(ring);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x2dd4bf, emissive: 0x14b8a6, emissiveIntensity: 1.5 }),
  );
  beacon.position.y = 1.72;
  g.add(beacon);

  const waveMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 1.1,
    transparent: true,
    opacity: 0.7,
  });
  const waves = [];
  for (let i = 0; i < 3; i++) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.18 + i * 0.14, 0.012, 8, 28), waveMat.clone());
    w.position.y = 1.72;
    w.rotation.x = Math.PI / 2;
    g.add(w);
    waves.push(w);
  }
  g.waves = waves;
  return shadow(g);
}

// ---------- 8. Lit Runway Strip ----------
export function runwayStrip() {
  const g = new THREE.Group();
  const tarmac = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.06, 26),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }),
  );
  tarmac.position.y = -0.03;
  tarmac.receiveShadow = true;
  g.add(tarmac);

  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.2,
  });
  for (let z = -11; z <= 11; z += 1.4) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.01, 0.72), stripeMat);
    st.position.set(0, 0.005, z);
    g.add(st);
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), lightMat);
      l.position.set(s * 1.15, 0.02, z);
      g.add(l);
    }
  }
  return g;
}

// ---------- 9. 3D Smartphone with Delayed Bank Notification ----------
export function smartphone() {
  const g = new THREE.Group();
  const shape = roundedRect(0.32, 0.64, 0.042);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -0.011);
  const chassis = new THREE.Mesh(
    geo,
    new THREE.MeshPhysicalMaterial({ color: 0x18181b, metalness: 0.7, roughness: 0.25 }),
  );
  g.add(chassis);

  const [c, ctx] = makeCanvas(512, 1024);
  const tex = canvasTex(c);
  const scrMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: 0.6,
    roughness: 0.1,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.6), scrMat);
  screen.position.z = 0.017;
  g.add(screen);

  function setLocked(showAlert) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 1024);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 108px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('18:45', 256, 220);
    ctx.font = '500 32px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Baggage Claim · Arrivals', 256, 280);

    if (showAlert) {
      ctx.fillStyle = '#1e192e';
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = 6;
      ctx.fillRect(34, 370, 444, 190);
      ctx.strokeRect(34, 370, 444, 190);
      ctx.fillStyle = '#34d399';
      ctx.textAlign = 'left';
      ctx.font = '700 30px sans-serif';
      ctx.fillText('BANK NOTIFICATION', 62, 428);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 32px sans-serif';
      ctx.fillText('Airline Snacks Approved', 62, 480);
      ctx.fillStyle = '#c4b5fd';
      ctx.font = '500 26px monospace';
      ctx.fillText('Posted 3 hrs after flight', 62, 526);
    }
    tex.needsUpdate = true;
  }
  setLocked(false);
  g.setLocked = setLocked;
  return shadow(g);
}

// ---------- 10. Glowing Encrypted Transaction Packet Cube ----------
export function dataCube(color = 0x6d28d9, size = 0.075) {
  return new THREE.Mesh(
    new THREE.BoxGeometry(size, size, size),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.3,
    }),
  );
}

// ---------- 11. Airplane Cabin Seat & Tray Table ----------
export function cabinSeatAndTray() {
  const g = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const trayMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.56), seatMat);
  cushion.position.set(0, 0.48, 0);
  g.add(cushion);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.92, 0.16), seatMat);
  backrest.position.set(0, 0.95, -0.25);
  backrest.rotation.x = -0.12;
  g.add(backrest);
  // Tray table mounted in front of passenger
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.025, 0.36), trayMat);
  tray.position.set(0, 0.78, 0.45);
  g.add(tray);
  return shadow(g);
}
