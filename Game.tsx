"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Move = { x: number; y: number };

export default function Game() {
  const mountRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const [toast, setToast] = useState("");
  const [fps, setFps] = useState(0);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
    } catch {
      setToast("WebGL is not available in this browser.");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    mount.appendChild(renderer.domElement);
    renderer.domElement.className = "game-canvas";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x83c5cf);
    scene.fog = new THREE.Fog(0x83c5cf, 95, 255);

    const camera = new THREE.PerspectiveCamera(62, mount.clientWidth / mount.clientHeight, 0.1, 400);
    camera.position.set(0, 7, 12);

    const hemi = new THREE.HemisphereLight(0xc9efff, 0x6a5943, 2.0);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe0a4, 2.1);
    sun.position.set(-55, 90, 35);
    scene.add(sun);

    const mat = (color: number, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
    const sandMat = mat(0xd9c28e);
    const grassMat = mat(0x527d54);
    const roadMat = mat(0x343c42);
    const lineMat = mat(0xe8d7a0);
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x268b9d, roughness: 0.35, metalness: 0.05 });
    const buildingMats = [0xd9a77e, 0xe7d6b7, 0x9bb9b0, 0xd17b5c, 0x9a9aab, 0xe3bd72].map(c => mat(c));
    const island = new THREE.Mesh(new THREE.CircleGeometry(145, 64), sandMat);
    island.rotation.x = -Math.PI / 2;
    island.position.y = -0.12;
    scene.add(island);
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(112, 64), grassMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.08;
    scene.add(lawn);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), waterMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.28;
    scene.add(sea);

    // Main road grid and painted lane markings.
    for (let i = -3; i <= 3; i++) {
      const x = i * 24;
      const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 210), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(x, 0.015, 0);
      scene.add(road);
      const zroad = new THREE.Mesh(new THREE.PlaneGeometry(210, 8), roadMat);
      zroad.rotation.x = -Math.PI / 2;
      zroad.position.set(0, 0.016, x);
      scene.add(zroad);
      for (let k = -4; k <= 4; k++) {
        const dash1 = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 3.2), lineMat);
        dash1.rotation.x = -Math.PI / 2;
        dash1.position.set(x, 0.035, k * 12);
        scene.add(dash1);
        const dash2 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.18), lineMat);
        dash2.rotation.x = -Math.PI / 2;
        dash2.position.set(k * 12, 0.036, x);
        scene.add(dash2);
      }
    }

    // Procedural low-poly Art Deco / tropical city blocks.
    let seed = 1977;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const buildingGroup = new THREE.Group();
    const colliders: THREE.Box3[] = [];
    for (let gx = -4; gx <= 4; gx++) {
      for (let gz = -4; gz <= 4; gz++) {
        if (Math.abs(gx) <= 1 && Math.abs(gz) <= 1) continue;
        if (rand() < 0.13) continue;
        const bx = gx * 24 + (rand() - 0.5) * 7;
        const bz = gz * 24 + (rand() - 0.5) * 7;
        const w = 7 + rand() * 7;
        const d = 7 + rand() * 7;
        const h = 7 + rand() * 27;
        const geometry = new THREE.BoxGeometry(w, h, d);
        const building = new THREE.Mesh(geometry, buildingMats[Math.floor(rand() * buildingMats.length)]);
        building.position.set(bx, h / 2, bz);
        buildingGroup.add(building);
        colliders.push(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(bx, h / 2, bz), new THREE.Vector3(w, h, d)));
        const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.5, d * 0.72), mat(0xf0d8ad));
        roof.position.set(bx, h + 0.25, bz);
        buildingGroup.add(roof);
        // Simple repeated window strips on the visible front face.
        const floors = Math.max(2, Math.floor(h / 3.2));
        for (let f = 0; f < floors; f++) {
          for (let win = -1; win <= 1; win++) {
            const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.08), mat(0x315b68, 0.35));
            windowMesh.position.set(bx + win * w * 0.25, 1.7 + f * 3, bz + d / 2 + 0.045);
            buildingGroup.add(windowMesh);
          }
        }
      }
    }
    scene.add(buildingGroup);

    // Palm trees, assembled from primitive meshes to avoid external assets.
    const palmGroup = new THREE.Group();
    const trunkMat = mat(0x805735);
    const leafMat = mat(0x236c4d);
    for (let i = 0; i < 85; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 28 + rand() * 82;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (Math.abs((x / 24) - Math.round(x / 24)) < 0.22 || Math.abs((z / 24) - Math.round(z / 24)) < 0.22) continue;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 5.2, 5), trunkMat);
      trunk.position.set(x, 2.6, z);
      trunk.rotation.z = (rand() - 0.5) * 0.12;
      palmGroup.add(trunk);
      for (let f = 0; f < 6; f++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.48, 4.4, 4), leafMat);
        const a = f * Math.PI / 3;
        leaf.position.set(x + Math.cos(a) * 1.7, 5.0, z + Math.sin(a) * 1.7);
        leaf.rotation.z = Math.cos(a) * 0.9;
        leaf.rotation.x = Math.sin(a) * 0.9;
        palmGroup.add(leaf);
      }
    }
    scene.add(palmGroup);

    // Player avatar.
    const player = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.48, 0.85, 3, 7), mat(0xe9e3d6));
    body.position.y = 1.1;
    player.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 8, 7), mat(0xb97850));
    head.position.y = 1.95;
    player.add(head);
    player.position.set(0, 0, 0);
    scene.add(player);

    const move: Move = { x: 0, y: 0 };
    const keys = new Set<string>();
    let yaw = 0;
    let cameraYaw = 0;
    let cameraPitch = 0.22;
    let dragging = false;
    let lastX = 0, lastY = 0;
    let lastTime = performance.now();
    let frameCount = 0, fpsTime = performance.now();
    let alive = true;

    const updateStick = (x: number, y: number) => {
      const el = stickRef.current;
      if (!el) return;
      const rect = el.parentElement!.getBoundingClientRect();
      const dx = x - (rect.left + rect.width / 2);
      const dy = y - (rect.top + rect.height / 2);
      const max = rect.width * 0.32;
      const len = Math.min(Math.hypot(dx, dy), max);
      const angle = Math.atan2(dy, dx);
      const nx = Math.cos(angle) * len;
      const ny = Math.sin(angle) * len;
      el.style.transform = `translate(${nx}px, ${ny}px)`;
      move.x = nx / max;
      move.y = ny / max;
    };
    const resetStick = () => {
      move.x = 0; move.y = 0;
      if (stickRef.current) stickRef.current.style.transform = "translate(0px, 0px)";
    };
    const onStick = (event: Event) => {
      const detail = (event as CustomEvent<Move>).detail;
      if (detail) { move.x = detail.x; move.y = detail.y; }
    };
    window.addEventListener("nh-stick", onStick);

    const onKeyDown = (e: KeyboardEvent) => keys.add(e.key.toLowerCase());
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest(".controls")) return;
      dragging = true; lastX = e.clientX; lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      cameraYaw -= (e.clientX - lastX) * 0.006;
      cameraPitch = THREE.MathUtils.clamp(cameraPitch + (e.clientY - lastY) * 0.003, -0.05, 0.65);
      lastX = e.clientX; lastY = e.clientY;
    };
    const onPointerUp = () => dragging = false;
    const resize = () => {
      if (!mount) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", resize);

    const animate = (now: number) => {
      if (!alive) return;
      requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.04);
      lastTime = now;
      const kx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
      const ky = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
      const mx = Math.abs(move.x) > 0.05 ? move.x : kx;
      const my = Math.abs(move.y) > 0.05 ? move.y : ky;
      const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
      const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
      const direction = forward.multiplyScalar(-my).add(right.multiplyScalar(mx));
      if (direction.lengthSq() > 0.001) {
        direction.normalize();
        const next = player.position.clone().addScaledVector(direction, dt * 7.2);
        const blocked = colliders.some(box => {
          const p = new THREE.Vector3(next.x, 1, next.z);
          const expanded = box.clone().expandByScalar(0.7);
          return expanded.containsPoint(p);
        });
        if (!blocked && Math.hypot(next.x, next.z) < 133) player.position.copy(next);
        yaw = Math.atan2(direction.x, direction.z);
        player.rotation.y = yaw;
      }
      const desiredYaw = cameraYaw + yaw * 0.12;
      const camDistance = 9.5;
      const target = new THREE.Vector3(
        player.position.x + Math.sin(desiredYaw) * camDistance * Math.cos(cameraPitch),
        player.position.y + 4.1 + Math.sin(cameraPitch) * 4,
        player.position.z + Math.cos(desiredYaw) * camDistance * Math.cos(cameraPitch)
      );
      camera.position.lerp(target, 1 - Math.pow(0.001, dt));
      camera.lookAt(player.position.x, player.position.y + 1.3, player.position.z);
      renderer.render(scene, camera);

      frameCount++;
      if (now - fpsTime > 1200) {
        setFps(Math.round(frameCount * 1000 / (now - fpsTime)));
        frameCount = 0; fpsTime = now;
      }
    };
    requestAnimationFrame(animate);

    return () => {
      alive = false;
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("nh-stick", onStick);
      window.removeEventListener("resize", resize);
      scene.traverse(obj => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
          materials.forEach(m => m.dispose());
        }
      });
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, []);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 1600);
  };

  const onStickStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const max = rect.width * 0.32;
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const len = Math.min(Math.hypot(dx, dy), max);
    const angle = Math.atan2(dy, dx);
    if (stickRef.current) stickRef.current.style.transform = `translate(${Math.cos(angle)*len}px, ${Math.sin(angle)*len}px)`;
    (window as Window & { __nhMove?: Move }).__nhMove = { x: Math.cos(angle)*len/max, y: Math.sin(angle)*len/max };
    // The game loop reads the shared movement vector through the exposed joystick event.
    window.dispatchEvent(new CustomEvent("nh-stick", { detail: (window as Window & { __nhMove?: Move }).__nhMove }));
  };

  return (
    <div className="game-root" ref={mountRef}>
      <div className="hud">
        <div>
          <div className="topbar">
            <div className="brand">
              <div className="brand-mark">A CITY WITH NO QUIET NIGHTS</div>
              <div className="brand-name">NEON HARBOR</div>
              <div className="location">PALM CITY · 1997</div>
            </div>
            <div className="status">FRAME RATE<strong>{fps || "--"} FPS</strong></div>
          </div>
          <div className="mission">
            <div className="mission-label">CURRENT OBJECTIVE</div>
            <div className="mission-title">A NEW FACE IN PALM CITY</div>
            <div className="mission-copy">Explore the streets. Find your place in a city built on sunshine, money and secrets.</div>
          </div>
        </div>
        <div className="bottom">
          <div className="controls">
            <div className="joystick"
              onPointerDown={onStickStart}
              onPointerMove={(e) => { if (e.buttons) onStickStart(e); }}
              onPointerUp={() => { if (stickRef.current) stickRef.current.style.transform = "translate(0px,0px)"; window.dispatchEvent(new CustomEvent("nh-stick", { detail: { x: 0, y: 0 } })); }}
              onPointerCancel={() => window.dispatchEvent(new CustomEvent("nh-stick", { detail: { x: 0, y: 0 } }))}>
              <div className="stick" ref={stickRef} />
            </div>
            <div className="action-stack">
              <button className="action-btn" onClick={() => notify("Interaction system coming in the next build.")}>USE</button>
              <button className="action-btn primary" onClick={() => notify("You are exploring Palm City.")}>ACTION</button>
            </div>
          </div>
          <div className="hint">DRAG SCREEN TO LOOK<br />LEFT STICK TO MOVE<br />WASD / ARROWS ALSO WORK</div>
        </div>
      </div>
      <div className={`toast ${toast ? "show" : ""}`}>{toast}</div>
    </div>
  );
}
