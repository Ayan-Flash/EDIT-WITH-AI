import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, sparks, streak } from './props.js';
import {
  airplane,
  bankBuilding,
  cabinSeatAndTray,
  cellTower,
  cloudLayer,
  dataCube,
  noWifiIcon,
  paymentCard,
  posTerminal,
  runwayStrip,
  smartphone,
} from './flightProps.js';
import { DURATION, CAPTIONS } from './captions.js';
import { kf, lerp, smooth, easeOut, easeInOut, range, V, cam, place, shake, ikArm } from './anim.js';

export { DURATION, CAPTIONS };
// Dip to black right on "Here's where debit cards and credit cards split."
export const FADES = [[28.66, 28.78, 28.88, 29.02]];

function idle(t, k = 1) {
  return Math.sin(t * 1.6) * 0.012 * k;
}

const STAND = {
  lSh: [0.05, 0, 0.16],
  rSh: [0.05, 0, -0.16],
  lEl: [-0.25, 0, 0],
  rEl: [-0.25, 0, 0],
  lHip: [0, 0, 0.07],
  rHip: [0, 0, -0.07],
  lAn: [0, 0, -0.07],
  rAn: [0, 0, 0.07],
};

function standPose(h, t, extra = {}) {
  const p = { ...STAND, ...extra };
  p.chest = [idle(t) + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0];
  h.setPose(p);
}

// ============ SHOT 1: 35,000 ft airplane + zero Wi-Fi ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 8, 5], sun: 2.5 });
  const plane = airplane();
  scene.add(plane);
  const clouds = cloudLayer(11, 24);
  scene.add(clouds);
  const noWifi = noWifiIcon();
  scene.add(noWifi);
  const c = cam(44);
  return {
    scene,
    camera: c,
    update(t) {
      const bank = Math.sin(t * 1.1) * 0.06;
      const bob = Math.sin(t * 1.6) * 0.08;
      plane.position.set(0, 0.5 + bob, -1.5 + t * 0.65);
      plane.rotation.set(-0.04, 0.35, bank);
      clouds.position.z = t * 1.8;

      const pulse = 1 + 0.08 * Math.sin(t * 7);
      noWifi.position.set(0, 1.85 + bob, plane.position.z + 0.15);
      noWifi.scale.setScalar(0.95 * pulse);
      noWifi.rotation.y = 0.25;

      const k = easeInOut(range(t, 0, 3.05));
      const s = shake(t, 0.45, 2);
      place(
        c,
        [lerp(4.4, 3.3, k) + s[0], lerp(1.75, 1.35, k) + s[1], plane.position.z + lerp(5.4, 4.1, k)],
        [0, 0.85, plane.position.z + 0.1],
      );
      return {
        dof: { focus: c.position.distanceTo(plane.position), aperture: 0.0018, maxblur: 0.006 },
        bloom: 0.55,
      };
    },
  };
}

// ============ SHOT 2: Cabin tray tap -> approves offline ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 2.2, sunDir: [-2, 6, 4], sun: 2.2 });
  const seat = cabinSeatAndTray();
  scene.add(seat);

  const passenger = makeHuman('casual', { shirtColor: 0x3b82f6 });
  passenger.root.position.set(0, -0.02, 0.02);
  scene.add(passenger.root);

  const pos = posTerminal();
  pos.position.set(0.08, 0.86, 0.48);
  pos.rotation.set(-0.95, -0.2, 0);
  pos.scale.setScalar(0.75);
  scene.add(pos);

  const card = paymentCard('credit');
  card.scale.setScalar(0.55);
  scene.add(card);

  const tapGlow = glowSprite(0x14b8a6, 0.09);
  scene.add(tapGlow);
  const sp = sparks(35, {
    speed: 0.55,
    spread: 1.4,
    gravity: -0.8,
    life: 0.55,
    size: 0.007,
    color: [0.1, 0.85, 0.7],
    seed: 19,
  });
  sp.position.set(0.08, 0.91, 0.48);
  scene.add(sp);

  const c = cam(34);
  return {
    scene,
    camera: c,
    update(t) {
      // Seated pose
      passenger.setPose({
        pelvis: [0, 0, 0],
        drop: -0.34,
        lHip: [-1.45, 0, 0.08],
        rHip: [-1.45, 0, -0.08],
        lKn: [1.45, 0, 0],
        rKn: [1.45, 0, 0],
        spine: [0.06, 0, 0],
        chest: [0.08 + idle(t), 0, 0],
        neck: [0.22, -0.1, 0],
        head: [0.16, -0.05, 0],
        lSh: [-0.45, 0.1, 0.15],
        lEl: [-0.85, 0, 0],
      });
      passenger.setMouth(t > 2.2 ? 0.25 : 0);

      // Card glides onto POS NFC pad around t=0.8..1.7, approved around t=2.25
      const tapK = smooth(range(t, 0.2, 1.05));
      const liftK = smooth(range(t, 1.9, 2.7));
      const cardPos = V(
        lerp(-0.22, 0.08, tapK),
        lerp(1.06, 0.94, tapK) + liftK * 0.07,
        lerp(0.32, 0.45, tapK),
      );
      card.position.copy(cardPos);
      card.rotation.set(-1.15, -0.15, 0.12);

      passenger.root.updateMatrixWorld(true);
      ikArm(
        passenger,
        'r',
        cardPos.clone().add(V(0.08, 0.02, -0.08)),
        V(-0.42, 0.95, 0.15),
        V(0, 1, 0),
      );

      if (t < 1.1) {
        pos.setScreen('TAP CARD', 'OFFLINE MODE', 'neutral');
      } else if (t < 2.2) {
        pos.setScreen('CHECKING...', 'READING CHIP', 'violet');
      } else {
        pos.setScreen('APPROVED', '2 SECONDS · OK', 'ok');
      }

      const it = t - 2.22;
      tapGlow.position.set(0.08, 0.94, 0.45);
      tapGlow.material.opacity = it > 0 ? Math.max(0, 0.7 - it * 0.5) : 0;
      tapGlow.scale.setScalar(0.14 + Math.max(0, it) * 0.15);
      sp.update(it);

      const camK = easeInOut(range(t, 0, 3.8));
      const s = shake(t, 0.4, 4);
      place(
        c,
        [lerp(0.55, 0.36, camK) + s[0], lerp(1.38, 1.24, camK) + s[1], lerp(1.25, 0.92, camK)],
        [0.05, 0.98, 0.42],
      );
      return {
        dof: { focus: c.position.distanceTo(pos.position), aperture: 0.008, maxblur: 0.01 },
        bloom: 0.55,
      };
    },
  };
}

// ============ SHOT 3: Broken signal between POS & Bank Tower ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-3, 6, 5] });
  const pos = posTerminal();
  pos.position.set(-0.42, 0.68, 0.05);
  pos.rotation.set(-0.25, 0.42, 0);
  pos.scale.setScalar(0.82);
  pos.setScreen('NO SIGNAL', 'CANNOT CALL BANK', 'err');
  scene.add(pos);

  const bank = bankBuilding();
  bank.position.set(0.46, 0.25, -0.35);
  bank.rotation.y = -0.4;
  bank.scale.setScalar(0.5);
  scene.add(bank);

  const barrier = noWifiIcon();
  barrier.position.set(0.0, 1.08, -0.1);
  barrier.scale.setScalar(0.65);
  scene.add(barrier);

  const packet = dataCube(0x8b5cf6, 0.08);
  scene.add(packet);
  const tr = streak();
  scene.add(tr);

  const hitSparks = sparks(45, {
    speed: 0.85,
    spread: 1.5,
    gravity: -2.0,
    life: 0.65,
    size: 0.01,
    color: [0.95, 0.25, 0.25],
    seed: 29,
  });
  hitSparks.position.copy(barrier.position);
  scene.add(hitSparks);

  const c = cam(42);
  return {
    scene,
    camera: c,
    update(t) {
      const hitT = 2.3;
      const pStart = V(-0.34, 0.84, 0.05);
      const pHit = V(-0.06, 1.06, -0.1);
      if (t < hitT) {
        const u = easeInOut(range(t, 0.5, hitT));
        packet.visible = true;
        packet.position.lerpVectors(pStart, pHit, u);
        packet.rotation.set(t * 4, t * 5, 0);
        tr.visible = true;
        tr.set(pStart, packet.position, 0.008, 0.6);
      } else {
        packet.visible = false;
        tr.visible = false;
      }

      const it = t - hitT;
      hitSparks.update(it);
      const bScale = it > 0 ? 0.65 + 0.16 * Math.exp(-it * 3) * Math.sin(it * 18) : 0.65 + 0.04 * Math.sin(t * 5);
      barrier.scale.setScalar(bScale);

      const k = easeInOut(range(t, 0, 5.58));
      const s = shake(t, it > 0 && it < 0.6 ? 2.2 : 0.45, 7);
      place(
        c,
        [lerp(-0.1, 0.1, k) + s[0], lerp(1.18, 1.08, k) + s[1], lerp(3.35, 2.95, k)],
        [0, 0.82, -0.15],
      );
      return {
        dof: { focus: c.position.distanceTo(barrier.position), aperture: 0.003, maxblur: 0.007 },
        bloom: 0.6,
      };
    },
  };
}

// ============ SHOT 4: Macro dive onto Gold EMV Chip + Cutaway Certificate ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.5, sunDir: [-2, 6, 5] });
  const card = paymentCard('credit');
  card.position.set(0, 0.7, 0);
  card.rotation.set(-0.65, 0.12, 0);
  card.scale.setScalar(1.8);
  scene.add(card);

  const pos = posTerminal();
  pos.position.set(0.32, 1.38, -0.35);
  pos.rotation.set(0.45, -0.3, 0);
  pos.scale.setScalar(0.9);
  pos.setScreen('CHIP READ', 'LOCAL CRYPTO', 'violet');
  scene.add(pos);

  const nfcPulse = dataCube(0x14b8a6, 0.032);
  scene.add(nfcPulse);
  const certGlow = glowSprite(0x14b8a6, 0.08);
  scene.add(certGlow);

  const c = cam(32);
  return {
    scene,
    camera: c,
    update(t) {
      scene.updateMatrixWorld(true);
      const chipWorld = card.chipGroup.getWorldPosition(V());
      const openT = smooth(range(t, 4.4, 5.8));
      // Open gold chip lid upward to reveal glowing digital cert + limit inside
      card.chipCover.rotation.x = -openT * 1.68;
      card.certSlab.material.emissiveIntensity = 0.6 + openT * 1.4;
      card.limitBar.material.emissiveIntensity = 0.6 + openT * 1.4;
      certGlow.position.copy(chipWorld).add(V(0, 0.03, 0.02));
      certGlow.material.opacity = 0.15 + openT * 0.55;

      // Wireless pulse bouncing between terminal and chip
      const pulseFrac = (t * 1.1) % 1;
      nfcPulse.position.lerpVectors(V(0.28, 1.25, -0.25), chipWorld, pulseFrac);
      nfcPulse.rotation.set(t * 5, t * 4, 0);
      nfcPulse.visible = t < 5.0;

      const k = easeInOut(range(t, 0, 9.5));
      const s = shake(t, 0.25, 9);
      const camPos = [
        lerp(0.32, chipWorld.x + 0.02, k) + s[0] * 0.3,
        lerp(1.32, chipWorld.y + 0.26, k) + s[1] * 0.3,
        lerp(1.45, chipWorld.z + 0.42, k),
      ];
      const lookTarget = [
        lerp(0.05, chipWorld.x, k),
        lerp(0.95, chipWorld.y, k),
        lerp(-0.08, chipWorld.z, k),
      ];
      place(c, camPos, lookTarget);
      return {
        dof: { focus: c.position.distanceTo(chipWorld), aperture: 0.015, maxblur: 0.014 },
        bloom: 0.65,
      };
    },
  };
}

// ============ SHOT 5: Local Signature Check -> Temporary Green Light ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 2, sunDir: [-2, 6, 4] });
  const card = paymentCard('credit');
  card.position.set(-0.22, 0.68, 0.12);
  card.rotation.set(-0.75, 0.25, 0);
  card.scale.setScalar(1.25);
  scene.add(card);

  const pos = posTerminal();
  pos.position.set(0.18, 0.96, -0.05);
  pos.rotation.set(-0.42, -0.28, 0);
  pos.scale.setScalar(1.05);
  scene.add(pos);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    emissive: 0x14b8a6,
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0.85,
  });
  const rings = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 8, 32), ringMat.clone());
    scene.add(m);
    return m;
  });

  const c = cam(34);
  return {
    scene,
    camera: c,
    update(t) {
      const verified = t >= 3.4;
      if (!verified) {
        pos.setScreen('VERIFY CERT', 'CHECKING RSA KEY', 'violet');
      } else {
        pos.setScreen('VALID CHIP', 'TEMP GREEN LIGHT', 'ok');
      }

      rings.forEach((m, i) => {
        const p = (t * 0.95 + i * 0.33) % 1;
        m.position.lerpVectors(V(-0.22, 0.72, 0.14), V(0.18, 1.15, -0.02), p);
        m.rotation.set(-0.6, 0, 0);
        m.scale.setScalar(0.45 + p * 0.85);
        m.material.opacity = (1 - p) * (verified ? 0.3 : 0.9);
      });

      const k = easeInOut(range(t, 0, 6.0));
      const s = shake(t, 0.35, 11);
      place(
        c,
        [lerp(-0.25, 0.25, k) + s[0], lerp(1.08, 1.18, k) + s[1], lerp(1.18, 0.92, k)],
        [lerp(-0.05, 0.16, k), lerp(0.88, 1.04, k), 0.02],
      );
      return {
        dof: { focus: c.position.distanceTo(pos.position), aperture: 0.008, maxblur: 0.01 },
        bloom: 0.65,
      };
    },
  };
}

// ============ SHOT 6: Credit Card vs Debit Card 3D Split ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 7, 5] });
  const credit = paymentCard('credit');
  credit.position.set(-0.44, 0.96, 0);
  credit.scale.setScalar(1.2);
  scene.add(credit);

  const debit = paymentCard('debit');
  debit.position.set(0.44, 0.96, 0);
  debit.scale.setScalar(1.2);
  scene.add(debit);

  const okRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.014, 12, 32),
    new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x10b981, emissiveIntensity: 1.3 }),
  );
  scene.add(okRing);

  const warnIcon = noWifiIcon();
  scene.add(warnIcon);

  const c = cam(40);
  return {
    scene,
    camera: c,
    update(t) {
      const isDebitPhase = t >= 9.1;
      const creditFocus = smooth(range(t, 1.5, 3.2)) * (1 - smooth(range(t, 8.6, 9.6)));
      const debitFocus = smooth(range(t, 9.1, 10.2));
      const debitShake = t >= 13.4 && t < 15.6 ? Math.sin(t * 42) * 0.025 : 0;

      credit.position.set(-0.44, 0.96 + Math.sin(t * 1.5) * 0.02, creditFocus * 0.25);
      credit.rotation.set(-0.08, 0.18 + Math.sin(t * 0.8) * 0.06, 0);

      debit.position.set(0.44 + debitShake, 0.96 + Math.cos(t * 1.5) * 0.02, debitFocus * 0.25);
      debit.rotation.set(-0.08, -0.18 + Math.sin(t * 0.8) * 0.06, debitShake * 1.5);

      okRing.visible = !isDebitPhase && t > 3.0;
      okRing.position.copy(credit.position).add(V(0, 0.34, 0.05));
      okRing.scale.setScalar(0.8 + 0.07 * Math.sin(t * 6));

      warnIcon.visible = isDebitPhase && t > 10.6;
      warnIcon.position.copy(debit.position).add(V(0, 0.28, 0.05));
      warnIcon.scale.setScalar(0.4 + (t > 13.4 ? 0.07 * Math.sin(t * 10) : 0));

      const camX = kf(
        t,
        [
          [0, 0.0],
          [2.0, -0.44],
          [8.5, -0.42],
          [9.8, 0.44],
          [16.5, 0.44],
        ],
        easeInOut,
      );
      const camZ = kf(
        t,
        [
          [0, 2.75],
          [2.2, 2.02],
          [8.5, 2.02],
          [10.0, 2.0],
          [16.5, 1.95],
        ],
        easeInOut,
      );
      const lookX = lerp(0, camX, 0.95);
      const s = shake(t, 0.35, 13);
      place(c, [camX + s[0], 1.05 + s[1], camZ], [lookX, 0.97, 0.1]);
      return {
        dof: {
          focus: c.position.distanceTo(isDebitPhase ? debit.position : credit.position),
          aperture: 0.004,
          maxblur: 0.007,
        },
        bloom: 0.6,
      };
    },
  };
}

// ============ SHOT 7: Store-and-Forward Locked Queue inside Terminal ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 2.5, sunDir: [-2, 6, 5] });
  const pos = posTerminal();
  pos.position.set(-0.24, 0.9, 0);
  pos.rotation.set(-0.08, 0.22, 0);
  pos.scale.setScalar(0.92);
  pos.setScreen('LOCKED QUEUE', 'STORED IN RAM', 'violet');
  scene.add(pos);

  const vaultGeo = new THREE.BoxGeometry(0.36, 0.54, 0.24);
  const vaultMat = new THREE.MeshPhysicalMaterial({
    color: 0x6d28d9,
    transparent: true,
    opacity: 0.18,
    roughness: 0.1,
    metalness: 0.1,
    transmission: 0.4,
  });
  const vault = new THREE.Mesh(vaultGeo, vaultMat);
  vault.position.set(0.24, 0.92, 0);
  scene.add(vault);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(vaultGeo),
    new THREE.LineBasicMaterial({ color: 0x8b5cf6 }),
  );
  edges.position.copy(vault.position);
  scene.add(edges);

  const cubes = [];
  for (let i = 0; i < 6; i++) {
    const c = dataCube(i % 2 === 0 ? 0x14b8a6 : 0x8b5cf6, 0.082);
    scene.add(c);
    cubes.push(c);
  }

  const c = cam(40);
  return {
    scene,
    camera: c,
    update(t) {
      let lockedCount = 0;
      cubes.forEach((cb, i) => {
        const start = i * 0.72;
        const drop = smooth(range(t, start, start + 0.65));
        if (drop > 0.9) lockedCount++;
        const col = i % 2 === 0 ? -0.075 : 0.075;
        const row = Math.floor(i / 2);
        const targetY = 0.74 + row * 0.14;
        cb.visible = t >= start;
        cb.position.set(0.24 + col, lerp(1.58, targetY, drop), 0);
        cb.rotation.set(0, (1 - drop) * 1.5, 0);
      });
      pos.setScreen('LOCKED QUEUE', `${lockedCount} TXNS SAVED`, 'violet');

      const k = easeInOut(range(t, 0, 6.1));
      const s = shake(t, 0.3, 17);
      place(
        c,
        [lerp(-0.1, 0.12, k) + s[0], lerp(1.08, 1.0, k) + s[1], lerp(2.25, 2.08, k)],
        [0.02, 0.91, 0],
      );
      return {
        dof: { focus: c.position.distanceTo(vault.position), aperture: 0.004, maxblur: 0.007 },
        bloom: 0.65,
      };
    },
  };
}

// ============ SHOT 8: Plane Lands -> Cell Tower -> Batch Upload to Bank ============
function shot8({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 7, 4] });
  const runway = runwayStrip();
  scene.add(runway);

  const plane = airplane();
  plane.scale.setScalar(0.48);
  scene.add(plane);

  const tower = cellTower();
  tower.position.set(-0.78, 0, -0.3);
  tower.scale.setScalar(0.88);
  scene.add(tower);

  const bank = bankBuilding();
  bank.position.set(0.85, 0, -1.2);
  bank.rotation.y = -0.45;
  bank.scale.setScalar(0.65);
  scene.add(bank);

  const batchCubes = [0, 1, 2, 3, 4].map((i) => {
    const m = dataCube(i % 2 === 0 ? 0x14b8a6 : 0x8b5cf6, 0.09);
    scene.add(m);
    return m;
  });

  const c = cam(44);
  return {
    scene,
    camera: c,
    update(t) {
      const landK = smooth(range(t, 0, 1.5));
      const pitch = lerp(-0.14, 0, smooth(range(t, 1.0, 2.0)));
      const pz = lerp(-5.5, 0.8, easeOut(range(t, 0, 3.6)));
      const py = lerp(1.35, 0.24, landK);
      plane.position.set(0, py, pz);
      plane.rotation.set(pitch, 0, 0);

      const syncStart = 2.4;
      tower.waves.forEach((w, i) => {
        const p = Math.max(0, ((t - syncStart) * 1.4 + i * 0.33) % 1);
        w.visible = t >= syncStart;
        w.scale.setScalar(0.5 + p * 2.0);
        w.material.opacity = (1 - p) * 0.85;
      });

      const bankTop = V(0.85, 0.95, -1.2);
      const towerTop = V(-0.78, 1.5, -0.3);
      batchCubes.forEach((cb, i) => {
        const start = syncStart + 0.4 + i * 0.48;
        const u = easeInOut(range(t, start, start + 1.4));
        cb.visible = t >= start && u < 0.99;
        const mid = V(0.05, 2.15, -0.75);
        const inv = 1 - u;
        cb.position.set(
          inv * inv * towerTop.x + 2 * inv * u * mid.x + u * u * bankTop.x,
          inv * inv * towerTop.y + 2 * inv * u * mid.y + u * u * bankTop.y,
          inv * inv * towerTop.z + 2 * inv * u * mid.z + u * u * bankTop.z,
        );
        cb.rotation.set(t * 4, t * 3, 0);
      });

      const camK = easeInOut(range(t, 0, 6.8));
      const s = shake(t, 0.35, 21);
      place(
        c,
        [lerp(0.95, -0.1, camK) + s[0], lerp(1.85, 2.15, camK) + s[1], lerp(4.8, 5.4, camK)],
        [0, lerp(0.65, 1.0, camK), lerp(0.1, -0.6, camK)],
      );
      return {
        dof: { focus: c.position.distanceTo(plane.position), aperture: 0.002, maxblur: 0.005 },
        bloom: 0.65,
      };
    },
  };
}

// ============ SHOT 9: Baggage Claim Phone Notification Buzz ============
function shot9({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 6, 4] });
  const passenger = makeHuman('casual', { shirtColor: 0x3b82f6 });
  passenger.root.position.set(-0.22, 0, -0.25);
  passenger.root.rotation.y = 0.28;
  scene.add(passenger.root);

  const phone = smartphone();
  scene.add(phone);

  const buzzGlow = glowSprite(0x8b5cf6, 0.09);
  scene.add(buzzGlow);

  const c = cam(38);
  return {
    scene,
    camera: c,
    update(t) {
      const buzzed = t >= 0.85;
      const buzzShake = buzzed && t < 2.2 ? Math.sin(t * 52) * 0.007 : 0;
      phone.setLocked(buzzed);

      standPose(passenger, t, {
        neck: [0.16, -0.08, 0],
        head: [0.12 - (buzzed ? 0.08 * Math.sin(range(t, 0.9, 1.8) * Math.PI) : 0), -0.08, 0],
      });
      passenger.setMouth(0);

      const pPos = V(0.12 + buzzShake, 1.3 + buzzShake * 0.4, 0.25);
      phone.position.copy(pPos);
      phone.rotation.set(-0.22, -0.22, 0.04);

      passenger.root.updateMatrixWorld(true);
      ikArm(
        passenger,
        'r',
        pPos.clone().add(V(-0.08, 0.02, -0.08)),
        V(-0.48, 1.08, 0.0),
        V(0, 0, 1),
      );

      buzzGlow.position.copy(pPos).add(V(0, 0.05, 0.02));
      buzzGlow.material.opacity = buzzed ? 0.35 + 0.15 * Math.sin(t * 8) : 0;

      const k = easeInOut(range(t, 0.3, 3.8));
      const s = shake(t, 0.25, 29);
      place(
        c,
        [lerp(0.32, 0.04, k) + s[0], lerp(1.48, 1.38, k) + s[1], lerp(1.85, 1.32, k)],
        [lerp(-0.04, 0.08, k), lerp(1.38, 1.32, k), lerp(0.05, 0.22, k)],
      );
      return {
        dof: { focus: c.position.distanceTo(pPos), aperture: 0.005, maxblur: 0.008 },
        bloom: 0.55,
      };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 3.05, build: shot1 },
  { start: 3.05, end: 6.86, build: shot2 },
  { start: 6.86, end: 12.44, build: shot3 },
  { start: 12.44, end: 22.65, build: shot4 },
  { start: 22.65, end: 28.81, build: shot5 },
  { start: 28.81, end: 45.37, build: shot6 },
  { start: 45.37, end: 51.51, build: shot7 },
  { start: 51.51, end: 58.46, build: shot8 },
  { start: 58.46, end: DURATION + 1, build: shot9 },
];
