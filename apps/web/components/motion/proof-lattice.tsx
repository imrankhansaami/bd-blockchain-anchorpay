"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useSafeReducedMotion } from "@/components/motion/use-safe-reduced-motion";

/**
 * A lightweight Three.js "permissioned proof lattice" used as an ambient
 * background in the proof section. It is dynamically imported so the three.js
 * bundle never blocks the first paint of the page.
 */
export default function ProofLattice({ className }: { className?: string }) {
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
      // WebGL is unavailable (or blocked). The CSS gradients remain as a fallback.
      return;
    }

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07110f, 0.055);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 8.5);

    const group = new THREE.Group();
    scene.add(group);

    const coreGeometry = new THREE.IcosahedronGeometry(1.55, 1);
    const coreMaterial = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      wireframe: true,
      transparent: true,
      opacity: 0.32,
    });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    group.add(core);

    const innerGeometry = new THREE.IcosahedronGeometry(1.05, 0);
    const innerMaterial = new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    const inner = new THREE.Mesh(innerGeometry, innerMaterial);
    group.add(inner);

    const nodeGeometry = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const nodeMaterial = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.5,
    });
    const nodePositions: THREE.Vector3[] = [];
    const nodeCount = 14;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let index = 0; index < nodeCount; index += 1) {
      const y = 1 - (index / (nodeCount - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = goldenAngle * index;
      const distance = 2.55 + (index % 3) * 0.4;
      nodePositions.push(
        new THREE.Vector3(
          Math.cos(theta) * radius * distance,
          y * distance,
          Math.sin(theta) * radius * distance,
        ),
      );
    }
    const nodes = nodePositions.map((position) => {
      const node = new THREE.Mesh(nodeGeometry, nodeMaterial);
      node.position.copy(position);
      node.lookAt(0, 0, 0);
      group.add(node);
      return node;
    });

    const linePoints: THREE.Vector3[] = [];
    nodes.forEach((node, index) => {
      linePoints.push(node.position.clone(), new THREE.Vector3(0, 0, 0));
      nodePositions
        .map((position, other) => ({ other, distance: position.distanceTo(node.position) }))
        .filter(({ other }) => other !== index)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 2)
        .forEach(({ other }) => linePoints.push(node.position.clone(), nodePositions[other].clone()));
    });
    const lineGeometry = new THREE.BufferGeometry().setFromPoints(linePoints);
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.13,
    });
    group.add(new THREE.LineSegments(lineGeometry, lineMaterial));

    const dustCount = 150;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let index = 0; index < dustCount; index += 1) {
      const radius = 5 + Math.random() * 5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dustPositions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      dustPositions[index * 3 + 1] = radius * Math.cos(phi);
      dustPositions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMaterial = new THREE.PointsMaterial({
      color: 0x6ee7b7,
      size: 0.035,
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
      group.rotation.y = time * 0.08 + pointer.x * 0.18;
      group.rotation.x = Math.sin(time * 0.16) * 0.08 + pointer.y * 0.12;
      core.rotation.y = -time * 0.1;
      inner.rotation.x = time * 0.16;
      inner.rotation.z = time * 0.08;
      nodes.forEach((node, index) => {
        node.rotation.x = time * (0.15 + index * 0.008);
        node.rotation.y = time * (0.2 + index * 0.006);
      });
      dust.rotation.y = time * 0.015;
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
