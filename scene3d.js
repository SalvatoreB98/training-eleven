import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SHOT_SPECS } from './drills-data.js';

const TYPE_COLORS = {
  block: 0x00f0ff,
  top:   0xff4d2e,
  bs:    0x39ff88,
  flat:  0xa855f7,
};

const TABLE_W = 1.525;
const TABLE_L = 2.74;
const TABLE_Y = 0.76;
const NET_H   = 0.1525;

const CAM_PRESETS = {
  player: { pos: new THREE.Vector3(0.0, 1.85, 2.72), target: new THREE.Vector3(0.0, 0.84, -0.35) },
  side:   { pos: new THREE.Vector3(2.85, 1.55, 0.45), target: new THREE.Vector3(0.0, 0.88, 0.05) },
  top:    { pos: new THREE.Vector3(0.0, 4.15, 0.35), target: new THREE.Vector3(0.0, 0.76, 0.0) },
  orbit:  { pos: new THREE.Vector3(1.95, 1.92, 2.35), target: new THREE.Vector3(0.0, 0.82, 0.0) },
};

export class Arena3D {
  constructor(canvas, onShotFired) {
    this.canvas = canvas;
    this.onShotFired = onShotFired;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06080c);
    this.scene.fog = new THREE.FogExp2(0x06080c, 0.095);

    const initW = canvas.parentElement?.clientWidth || window.innerWidth;
    const initH = canvas.parentElement?.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(44, initW / initH, 0.1, 40);
    this.camera.position.copy(CAM_PRESETS.player.pos);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(initW, initH, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 6.5;
    this.controls.target.copy(CAM_PRESETS.player.target);

    this.camMode = 'player';
    this.camLerpTargetPos = null;
    this.camLerpTargetLook = null;
    this.mouseParallax = { x: 0, y: 0 };

    this.activeDrill = null;
    this.level = 2;
    this.stepIndex = 0;
    this.nextLaunchAt = 0;

    this.activeBalls = [];
    this.ripples = [];
    this.previewArcs = new THREE.Group();
    this.scene.add(this.previewArcs);

    this.clock = new THREE.Clock();

    this._buildLights();
    this._buildEnvironment();
    this._buildTable();
    this._buildLauncher();
    this._buildParticles();
    this._bindEvents();
    this._animate();
  }

  _buildLights() {
    this.scene.add(new THREE.AmbientLight(0x8aa4c8, 0.55));

    const overhead = new THREE.SpotLight(0xffffff, 24, 12, Math.PI / 3.2, 0.55, 1.3);
    overhead.position.set(0, 4.6, 0.2);
    overhead.target.position.set(0, TABLE_Y, 0);
    this.scene.add(overhead, overhead.target);

    const rimCyan = new THREE.PointLight(0x00f0ff, 6.5, 8);
    rimCyan.position.set(-2.3, 1.8, -1.5);
    this.scene.add(rimCyan);

    const rimCoral = new THREE.PointLight(0xff4d2e, 5.5, 8);
    rimCoral.position.set(2.3, 1.6, 1.7);
    this.scene.add(rimCoral);
  }

  _buildEnvironment() {
    // Sleek dark floor with subtle glowing architectural grid
    const floorGeo = new THREE.PlaneGeometry(24, 24);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x070a10,
      roughness: 0.72,
      metalness: 0.25,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    const grid = new THREE.GridHelper(18, 36, 0x162436, 0x0d1520);
    grid.position.y = 0.002;
    this.scene.add(grid);

    // Subtle glowing court perimeter frame
    const courtGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(4.6, 7.2));
    const courtLine = new THREE.LineSegments(
      courtGeo,
      new THREE.LineBasicMaterial({ color: 0x1e3a5f, transparent: true, opacity: 0.45 })
    );
    courtLine.rotation.x = -Math.PI / 2;
    courtLine.position.y = 0.005;
    this.scene.add(courtLine);
  }

  _buildTable() {
    const group = new THREE.Group();

    // Tabletop (ITTF midnight navy-blue matte finish)
    const topGeo = new THREE.BoxGeometry(TABLE_W, 0.04, TABLE_L);
    const topMat = new THREE.MeshStandardMaterial({
      color: 0x0c223c,
      roughness: 0.36,
      metalness: 0.14,
    });
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.y = TABLE_Y - 0.02;
    group.add(top);

    // Side edge trim
    const trimGeo = new THREE.BoxGeometry(TABLE_W + 0.012, 0.05, TABLE_L + 0.012);
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x111824, roughness: 0.5, metalness: 0.6 });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = TABLE_Y - 0.048;
    group.add(trim);

    // Crisp white ITTF lines
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xeaf4ff });
    const lineY = TABLE_Y + 0.0015;
    const w = 0.018;

    const addLine = (lx, lz, px, pz) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(lx, lz), lineMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(px, lineY, pz);
      group.add(m);
    };
    // Perimeter
    addLine(TABLE_W, w, 0,  TABLE_L / 2 - w / 2);
    addLine(TABLE_W, w, 0, -TABLE_L / 2 + w / 2);
    addLine(w, TABLE_L,  TABLE_W / 2 - w / 2, 0);
    addLine(w, TABLE_L, -TABLE_W / 2 + w / 2, 0);
    // Center line
    addLine(0.008, TABLE_L, 0, 0);

    // Subtle tactical zone dividers on player half (z > 0): BH / MID / FH
    const zoneMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.12 });
    [-0.24, 0.24].forEach((zx) => {
      const zLine = new THREE.Mesh(new THREE.PlaneGeometry(0.005, TABLE_L / 2), zoneMat);
      zLine.rotation.x = -Math.PI / 2;
      zLine.position.set(zx, lineY + 0.0005, TABLE_L / 4);
      group.add(zLine);
    });

    // Legs & undercarriage
    const legMat = new THREE.MeshStandardMaterial({ color: 0x141b26, roughness: 0.4, metalness: 0.75 });
    const legGeo = new THREE.BoxGeometry(0.045, TABLE_Y - 0.06, 0.045);
    [[-0.58, -1.02], [0.58, -1.02], [-0.58, 1.02], [0.58, 1.02]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, (TABLE_Y - 0.06) / 2, lz);
      group.add(leg);
    });

    // Net (translucent tech mesh + bright white top tape + metallic posts)
    const netW = TABLE_W + 0.28;
    const netCanvas = document.createElement('canvas');
    netCanvas.width = 128; netCanvas.height = 32;
    const ctx = netCanvas.getContext('2d');
    ctx.strokeStyle = 'rgba(200,225,255,0.45)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 128; x += 6) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 32); ctx.stroke(); }
    for (let y = 0; y < 32; y += 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke(); }
    const netTex = new THREE.CanvasTexture(netCanvas);
    netTex.wrapS = THREE.RepeatWrapping;
    netTex.wrapT = THREE.RepeatWrapping;
    netTex.repeat.set(6, 2);

    const netMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(netW, NET_H),
      new THREE.MeshBasicMaterial({ map: netTex, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    netMesh.position.set(0, TABLE_Y + NET_H / 2, 0);
    group.add(netMesh);

    const tape = new THREE.Mesh(
      new THREE.BoxGeometry(netW, 0.015, 0.006),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    tape.position.set(0, TABLE_Y + NET_H, 0);
    group.add(tape);

    const postGeo = new THREE.CylinderGeometry(0.01, 0.01, NET_H + 0.04, 12);
    [-netW / 2, netW / 2].forEach((px) => {
      const post = new THREE.Mesh(postGeo, legMat);
      post.position.set(px, TABLE_Y + NET_H / 2, 0);
      group.add(post);
    });

    this.scene.add(group);
  }

  _buildLauncher() {
    this.launcher = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.07, 0.18, 20),
      new THREE.MeshStandardMaterial({ color: 0x1b2434, roughness: 0.35, metalness: 0.7 })
    );
    body.rotation.x = Math.PI / 2;
    this.launcher.add(body);

    this.launcherRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.008, 12, 28),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff })
    );
    this.launcherRing.position.z = 0.09;
    this.launcher.add(this.launcherRing);

    this.launcher.position.set(0, TABLE_Y + 0.25, -TABLE_L / 2 - 0.2);
    this.launcherTargetPos = this.launcher.position.clone();
    this.scene.add(this.launcher);
  }

  _buildParticles() {
    const count = 220;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * 9;
      pos[i * 3 + 1] = 0.3 + Math.random() * 3.8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 9;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.particles = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0x6ea8fe, size: 0.022, transparent: true, opacity: 0.38 })
    );
    this.scene.add(this.particles);
  }

  _bindEvents() {
    const updateSize = () => {
      const wrap = this.canvas.parentElement;
      const w = wrap?.clientWidth || window.innerWidth;
      const h = wrap?.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', updateSize);
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      new ResizeObserver(updateSize).observe(this.canvas.parentElement);
    }
    window.addEventListener('mousemove', (e) => {
      this.mouseParallax.x = (e.clientX / window.innerWidth - 0.5) * 0.14;
      this.mouseParallax.y = (e.clientY / window.innerHeight - 0.5) * 0.08;
    });
  }

  setCameraPreset(mode) {
    this.camMode = mode;
    const p = CAM_PRESETS[mode] || CAM_PRESETS.player;
    this.camLerpTargetPos = p.pos.clone();
    this.camLerpTargetLook = p.target.clone();
  }

  setDrill(drill, level) {
    this.activeDrill = drill;
    this.level = level;
    this.stepIndex = 0;
    this.nextLaunchAt = this.clock.getElapsedTime() + 0.15;
    this._rebuildPreviewArcs();
  }

  _buildTrajectoryPoints(shotSpec, spreadOffsetX = 0) {
    const params = this.level === 2 ? shotSpec.l2 : shotSpec.l1;
    const startZ = -TABLE_L / 2 - shotSpec.z0;
    const bounceZ = shotSpec.short ? 0.52 : (0.98 + (Math.random() - 0.5) * 0.14);
    const endZ = TABLE_L / 2 + 0.55;

    const startX = shotSpec.x0;
    const bounceX = THREE.MathUtils.clamp(shotSpec.x1 + spreadOffsetX, -TABLE_W / 2 + 0.09, TABLE_W / 2 - 0.09);
    const endX = bounceX + (bounceX - startX) * ((endZ - bounceZ) / (bounceZ - startZ));

    const startY = TABLE_Y + (shotSpec.short ? 0.14 : 0.28);
    // Higher topspin = lower, sharper Magnus dip; backspin = higher floatier arc
    const apexY = shotSpec.short
      ? TABLE_Y + 0.30
      : shotSpec.type === 'bs'
        ? TABLE_Y + 0.36
        : TABLE_Y + Math.max(0.24, 0.38 - (params.tb / 120) * 0.12);

    const postBounceY = shotSpec.short
      ? TABLE_Y + 0.16
      : shotSpec.type === 'bs'
        ? TABLE_Y + 0.19
        : TABLE_Y + 0.32 + (params.tb / 120) * 0.08;

    const p0 = new THREE.Vector3(startX, startY, startZ);
    const pMid = new THREE.Vector3((startX + bounceX) * 0.5, apexY, (startZ + bounceZ) * 0.45);
    const pBounce = new THREE.Vector3(bounceX, TABLE_Y + 0.02, bounceZ);
    const pEnd = new THREE.Vector3(endX, postBounceY, endZ);

    const arc1 = new THREE.QuadraticBezierCurve3(p0, pMid, pBounce);
    const arc2 = new THREE.QuadraticBezierCurve3(
      pBounce,
      new THREE.Vector3((bounceX + endX) * 0.5, postBounceY + 0.07, (bounceZ + endZ) * 0.5),
      pEnd
    );
    return { arc1, arc2, p0, pBounce, color: TYPE_COLORS[shotSpec.type] || 0x00f0ff, params };
  }

  _rebuildPreviewArcs() {
    while (this.previewArcs.children.length) {
      const c = this.previewArcs.children.pop();
      c.geometry?.dispose();
      c.material?.dispose();
    }
    if (!this.activeDrill) return;

    const uniqueKeys = [...new Set(this.activeDrill.shots)];
    uniqueKeys.forEach((key) => {
      const spec = SHOT_SPECS[key];
      if (!spec) return;
      const { arc1, pBounce, color } = this._buildTrajectoryPoints(spec, 0);
      const pts = arc1.getPoints(36);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.34 });
      this.previewArcs.add(new THREE.Line(geo, mat));

      // Subtle landing zone target ring
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.055, 0.072, 28),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pBounce.x, TABLE_Y + 0.004, pBounce.z);
      this.previewArcs.add(ring);
    });
  }

  _fireNextShot(now) {
    if (!this.activeDrill) return;
    const list = this.activeDrill.shots;
    const idx = this.activeDrill.random
      ? Math.floor(Math.random() * list.length)
      : (this.stepIndex % list.length);
    this.stepIndex = (this.stepIndex + 1) % list.length;

    const key = list[idx];
    const spec = SHOT_SPECS[key];
    if (!spec) return;

    const spreadX = (Math.random() - 0.5) * 2 * (spec.spreadX || 0.07);
    const traj = this._buildTrajectoryPoints(spec, spreadX);

    // Move launcher smoothly to origin
    this.launcherTargetPos.set(traj.p0.x, traj.p0.y, traj.p0.z - 0.06);
    this.launcherRing.material.color.setHex(traj.color);

    // Create glowing 3D ping-pong ball + trail
    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: traj.color,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      })
    );
    ballMesh.position.copy(traj.p0);
    this.scene.add(ballMesh);

    const trailPts = Array.from({ length: 14 }, () => traj.p0.clone());
    const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPts);
    const trailMat = new THREE.LineBasicMaterial({ color: traj.color, transparent: true, opacity: 0.85 });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    this.scene.add(trailLine);

    const flightDur = Math.max(0.32, Math.min(0.72, 3.8 / traj.params.spd));
    this.activeBalls.push({
      mesh: ballMesh,
      trailLine,
      trailPts,
      arc1: traj.arc1,
      arc2: traj.arc2,
      pBounce: traj.pBounce,
      color: traj.color,
      bornAt: now,
      dur1: flightDur,
      dur2: flightDur * 0.55,
      bounced: false,
    });

    if (this.onShotFired) this.onShotFired(idx, key, spec);

    const rateJitter = (Math.random() - 0.5) * 0.08;
    this.nextLaunchAt = now + Math.max(0.55, traj.params.rate + rateJitter);
  }

  _spawnRipple(pos, color) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.02, 0.04, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, TABLE_Y + 0.006, pos.z);
    this.scene.add(mesh);
    this.ripples.push({ mesh, age: 0 });
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const now = this.clock.getElapsedTime();

    // Launch cadence
    if (this.activeDrill && now >= this.nextLaunchAt) {
      this._fireNextShot(now);
    }

    // Smooth launcher glide
    this.launcher.position.lerp(this.launcherTargetPos, 0.16);
    this.launcher.lookAt(0, TABLE_Y, 0.9);

    // Update flying balls
    for (let i = this.activeBalls.length - 1; i >= 0; i--) {
      const b = this.activeBalls[i];
      const elapsed = now - b.bornAt;
      let pos;
      if (elapsed <= b.dur1) {
        const t = elapsed / b.dur1;
        pos = b.arc1.getPoint(t);
      } else {
        if (!b.bounced) {
          b.bounced = true;
          this._spawnRipple(b.pBounce, b.color);
        }
        const t2 = (elapsed - b.dur1) / b.dur2;
        if (t2 >= 1) {
          this.scene.remove(b.mesh, b.trailLine);
          b.mesh.geometry.dispose();
          b.mesh.material.dispose();
          b.trailLine.geometry.dispose();
          b.trailLine.material.dispose();
          this.activeBalls.splice(i, 1);
          continue;
        }
        pos = b.arc2.getPoint(t2);
      }
      b.mesh.position.copy(pos);
      b.trailPts.pop();
      b.trailPts.unshift(pos.clone());
      b.trailLine.geometry.setFromPoints(b.trailPts);
    }

    // Update bounce ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      const k = r.age / 0.55;
      if (k >= 1) {
        this.scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        this.ripples.splice(i, 1);
        continue;
      }
      const s = 1 + k * 4.5;
      r.mesh.scale.set(s, s, 1);
      r.mesh.material.opacity = (1 - k) * 0.85;
    }

    // Camera transitions & subtle motion
    if (this.camMode === 'orbit') {
      const angle = now * 0.22;
      this.camera.position.x = Math.sin(angle) * 2.95;
      this.camera.position.z = Math.cos(angle) * 2.95;
      this.camera.position.y = 1.78 + Math.sin(now * 0.4) * 0.14;
      this.controls.target.lerp(CAM_PRESETS.orbit.target, 0.05);
    } else if (this.camLerpTargetPos) {
      this.camera.position.lerp(this.camLerpTargetPos, 0.08);
      this.controls.target.lerp(this.camLerpTargetLook, 0.08);
      if (this.camera.position.distanceTo(this.camLerpTargetPos) < 0.02) {
        this.camLerpTargetPos = null;
      }
    }

    // Gentle floating particles
    this.particles.rotation.y = now * 0.025;

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
