"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useSafeReducedMotion } from "@/components/motion/use-safe-reduced-motion";

/**
 * A compact Three.js orbit that sits behind the hero dashboard. The orbiting
 * blocks mirror the settlement pipeline: checkout, ledger, bank payout, proof.
 * It is dynamically imported and pauses when the hero leaves the viewport.
 */
export default function HeroOrbit({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const reduce = useSafeReducedMotion();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 7);

    const group = new THREE.Group();
    scene.add(group);

    const coreGeometry = new THREE.IcosahedronGeometry(1.35, 1);
    const coreMaterial = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      wireframe: true,
      transparent: true,
      opacity: 0.38,
    });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    group.add(core);

    const innerGeometry = new THREE.OctahedronGeometry(0.82, 0);
    const innerMaterial = new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    const inner = new THREE.Mesh(innerGeometry, innerMaterial);
    group.add(inner);

    const ringGeometry = new THREE.TorusGeometry(2.15, 0.006, 6, 120);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.3,
    });
    const ringA = new THREE.Mesh(ringGeometry, ringMaterial);
    ringA.rotation.x = Math.PI * 0.42;
    group.add(ringA);
    const ringB = new THREE.Mesh(ringGeometry, ringMaterial);
    ringB.rotation.y = Math.PI * 0.32;
    ringB.rotation.z = Math.PI * 0.18;
    group.add(ringB);

    const blockGeometry = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const blockMaterial = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.6,
    });
    const orbiters = Array.from({ length: 9 }, (_, index) => {
      const block = new THREE.Mesh(blockGeometry, blockMaterial);
      block.userData = {
        angle: (index / 9) * Math.PI * 2,
        radius: 2.35 + (index % 3) * 0.22,
        speed: 0.18 + (index % 2) * 0.05,
        tilt: (index % 4) * 0.3,
      };
      group.add(block);
      return block;
    });

    const dustCount = 90;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let index = 0; index < dustCount; index += 1) {
      const radius = 3.2 + Math.random() * 3.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dustPositions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      dustPositions[index * 3 + 1] = radius * Math.cos(phi);
      dustPositions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMaterial = new THREE.PointsMaterial({
      color: 0x99f6e4,
      size: 0.025,
      transparent: true,
      opacity: 0.35,
      sizeAttenuation: true,
    });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    scene.add(dust);

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let frame = 0;
    let running = true;
    let visible = true;
    const startedAt = performance.now();

    const render = () => {
      if (!running || !visible) return;
      const time = (performance.now() - startedAt) / 1000;
      group.rotation.y = time * 0.1 + pointer.x * 0.14;
      group.rotation.x = Math.sin(time * 0.18) * 0.08 + pointer.y * 0.1;
      core.rotation.y = -time * 0.12;
      inner.rotation.x = time * 0.2;
      inner.rotation.z = time * 0.1;
      ringA.rotation.z = time * 0.08;
      ringB.rotation.x = time * 0.06;
      orbiters.forEach((block) => {
        const { angle, radius, speed, tilt } = block.userData;
        const current = angle + time * speed;
        block.position.set(
          Math.cos(current) * radius,
          Math.sin(current * 1.4 + tilt) * 0.55,
          Math.sin(current) * radius,
        );
        block.rotation.x = time * 0.4;
        block.rotation.y = time * 0.5;
      });
      dust.rotation.y = time * 0.018;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };

    const resize = () => {
      const width = host.clientWidth || 1;
      const height = host.clientHeight || 1;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };

    resize();
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    if (reduce) {
      renderer.render(scene, camera);
    } else {
      frame = requestAnimationFrame(render);
    }

    const visibility = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        cancelAnimationFrame(frame);
        if (visible && !reduce) {
          frame = requestAnimationFrame(render);
        }
      },
      { threshold: 0.03 },
    );
    visibility.observe(host);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      visibility.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);

      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments || object instanceof THREE.Points) {
          geometries.add(object.geometry);
          if (Array.isArray(object.material)) {
            object.material.forEach((material) => materials.add(material));
          } else {
            materials.add(object.material);
          }
        }
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
      if (renderer.domElement.parentElement === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [reduce]);

  return <div ref={hostRef} className={className} aria-hidden="true" />;
}
