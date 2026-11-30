"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Interactive WebGL hero: a cluster of glossy shapes held together by springs.
 * The pointer pushes them around (with its own velocity), they collide with
 * each other and settle back home. Pauses when off screen.
 */

interface Body {
  mesh: THREE.Mesh;
  home: THREE.Vector3;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  radius: number;
}

// Deterministic pseudo-random so the layout is stable between visits
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export default function HeroScene({ className = "", play = true }: { className?: string; play?: boolean }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const playRef = useRef(play);
  playRef.current = play;

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return; // No WebGL: the stage's CSS background still looks fine
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = "block";
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0, 22);

    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(6, 8, 10);
    scene.add(key, new THREE.AmbientLight(0xffffff, 0.25));
    const rim = new THREE.PointLight(0x8b5cf6, 60, 40);
    rim.position.set(-8, -4, 6);
    scene.add(rim);

    // Shapes and materials
    const geos = [
      new THREE.CapsuleGeometry(0.55, 1.5, 8, 24),
      new THREE.SphereGeometry(0.95, 40, 24),
      new THREE.TorusGeometry(0.78, 0.34, 24, 64),
      new RoundedBoxGeometry(1.5, 1.5, 1.5, 5, 0.32),
    ];
    const geoRadius = [1.3, 0.95, 1.12, 1.15];
    const mats = [
      new THREE.MeshPhysicalMaterial({ color: 0x6d3cff, roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 }),
      new THREE.MeshPhysicalMaterial({ color: 0x121218, roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 }),
      new THREE.MeshPhysicalMaterial({ color: 0xeeeaff, roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1 }),
      new THREE.MeshPhysicalMaterial({ color: 0xff5fa2, roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 }),
    ];
    const matWeights = [0.38, 0.27, 0.27, 0.08];

    const rand = rng(7);
    const pickMat = () => {
      let r = rand();
      for (let i = 0; i < mats.length; i++) {
        if ((r -= matWeights[i]) <= 0) return mats[i];
      }
      return mats[0];
    };

    const group = new THREE.Group();
    scene.add(group);
    const bodies: Body[] = [];

    const buildBodies = (count: number, spreadX: number, spreadY: number) => {
      for (const b of bodies) group.remove(b.mesh);
      bodies.length = 0;
      for (let i = 0; i < count; i++) {
        const gi = Math.floor(rand() * geos.length);
        const mesh = new THREE.Mesh(geos[gi], pickMat());
        const s = 0.75 + rand() * 0.6;
        mesh.scale.setScalar(s);
        mesh.rotation.set(rand() * 6, rand() * 6, rand() * 6);
        const home = new THREE.Vector3(
          (rand() * 2 - 1) * spreadX,
          (rand() * 2 - 1) * spreadY,
          (rand() * 2 - 1) * 3
        );
        // Start below the frame so the cluster rises in on intro
        mesh.position.set(home.x * 0.6, home.y - 16 - rand() * 6, home.z);
        bodies.push({
          mesh,
          home,
          vel: new THREE.Vector3(),
          spin: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.4),
          radius: geoRadius[gi] * s,
        });
        group.add(mesh);
      }
    };

    // Pointer in world space (on the z=0 plane)
    const pointer = new THREE.Vector3(999, 999, 0);
    const prevPointer = new THREE.Vector3(999, 999, 0);
    const pointerVel = new THREE.Vector3();
    const ndc = new THREE.Vector2();
    const ray = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    let pointerActive = false;
    let parallaxX = 0, parallaxY = 0;

    const onPointer = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      pointerActive = x >= 0 && x <= 1 && y >= 0 && y <= 1;
      ndc.set(x * 2 - 1, -(y * 2 - 1));
      parallaxX = ndc.x;
      parallaxY = ndc.y;
      ray.setFromCamera(ndc, camera);
      ray.ray.intersectPlane(plane, pointer);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    // Sizing
    let w = 0, h = 0;
    const resize = () => {
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = w + "px";
      renderer.domElement.style.height = h + "px";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // Fit the cluster to the visible area at z=0
      const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      const visW = visH * camera.aspect;
      // (Re)build on first run or when crossing the mobile breakpoint
      const count = w < 768 ? 18 : 30;
      if (bodies.length !== count) buildBodies(count, visW * 0.42, visH * 0.4);
      else {
        // Rescale homes for the new aspect
        const sx = (visW * 0.42) / (group.userData.spreadX || visW * 0.42);
        const sy = (visH * 0.4) / (group.userData.spreadY || visH * 0.4);
        for (const b of bodies) b.home.set(b.home.x * sx, b.home.y * sy, b.home.z);
      }
      group.userData.spreadX = visW * 0.42;
      group.userData.spreadY = visH * 0.4;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    // Pause when off screen or tab hidden
    let onScreen = true;
    const io = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));
    io.observe(wrap);

    const tmp = new THREE.Vector3();
    const relVel = new THREE.Vector3();
    const clock = new THREE.Clock();
    let raf = 0;
    let time = 0;

    const step = (dt: number) => {
      time += dt;
      pointerVel.subVectors(pointer, prevPointer).divideScalar(Math.max(dt, 1e-3));
      if (pointerVel.length() > 80) pointerVel.setLength(80);
      prevPointer.copy(pointer);

      const started = playRef.current;
      const k = started ? 3.2 : 0; // spring to home
      const damp = Math.pow(0.9, dt * 60);
      const R = 4.2; // pointer influence radius

      for (const b of bodies) {
        const p = b.mesh.position;
        // Gentle idle drift so the scene breathes
        tmp.set(
          Math.sin(time * 0.6 + b.home.y) * 0.25,
          Math.cos(time * 0.5 + b.home.x) * 0.25,
          0
        );
        b.vel.addScaledVector(tmp.add(b.home).sub(p), k * dt);

        if (pointerActive && started) {
          tmp.subVectors(p, pointer);
          tmp.z *= 0.4;
          const d = tmp.length();
          if (d < R + b.radius) {
            const push = (1 - d / (R + b.radius)) * 60;
            b.vel.addScaledVector(tmp.normalize(), push * dt);
            b.vel.addScaledVector(pointerVel, 0.9 * dt * (1 - d / (R + b.radius)));
          }
        }
      }

      // Soft collisions
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i], c = bodies[j];
          tmp.subVectors(a.mesh.position, c.mesh.position);
          const d = tmp.length();
          const min = (a.radius + c.radius) * 0.92;
          if (d > 0 && d < min) {
            const overlap = (min - d) / 2;
            tmp.divideScalar(d);
            a.mesh.position.addScaledVector(tmp, overlap);
            c.mesh.position.addScaledVector(tmp, -overlap);
            const rel = tmp.dot(relVel.subVectors(a.vel, c.vel));
            if (rel < 0) {
              a.vel.addScaledVector(tmp, -rel * 0.5);
              c.vel.addScaledVector(tmp, rel * 0.5);
            }
          }
        }
      }

      for (const b of bodies) {
        b.vel.multiplyScalar(damp);
        b.mesh.position.addScaledVector(b.vel, dt);
        const speed = b.vel.length();
        b.mesh.rotation.x += (b.spin.x + b.vel.y * 0.08) * dt * (1 + speed * 0.1);
        b.mesh.rotation.y += (b.spin.y + b.vel.x * 0.08) * dt * (1 + speed * 0.1);
        b.mesh.rotation.z += b.spin.z * dt;
      }

      // Camera parallax
      camera.position.x += (parallaxX * 1.2 - camera.position.x) * 0.05;
      camera.position.y += (parallaxY * 0.8 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 1 / 30);
      if (!onScreen || document.hidden || !w) return;
      if (!reduceMotion) step(dt);
      else if (playRef.current) for (const b of bodies) b.mesh.position.copy(b.home);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      ro.disconnect();
      io.disconnect();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={wrapRef} className={className} aria-hidden />;
}
