"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Architectural 3D topographic wave plane for the hero backdrop.
 * Zero floating orbs or decorative blobs—just a restrained, precision-angled
 * wireframe surface that responds smoothly to scroll and pointer movement.
 */
export default function HeroScene3D() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 640;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 3.2, 11.5);
    camera.lookAt(0, 0, 0);

    // Architectural topographic wave plane
    const planeGeo = new THREE.PlaneGeometry(34, 18, 52, 28);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.11,
    });

    const waveMesh = new THREE.Mesh(planeGeo, planeMat);
    waveMesh.rotation.x = -Math.PI / 2.45;
    waveMesh.position.set(0, -1.6, -1.5);
    scene.add(waveMesh);

    const posAttr = planeGeo.attributes.position as THREE.BufferAttribute;
    const baseZ = new Float32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) {
      baseZ[i] = posAttr.getZ(i);
    }

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let scrollProgress = 0;
    let isVisible = true;
    let isHidden = document.hidden;
    let rafId = 0;
    const clock = new THREE.Clock();

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleScroll = () => {
      const rect = container.getBoundingClientRect();
      scrollProgress = Math.max(
        -1,
        Math.min(1, -rect.top / Math.max(rect.height, 1))
      );
    };

    const handleResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const handleVisibility = () => {
      isHidden = document.hidden;
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      isVisible = false;
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    observer.observe(container);

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    document.addEventListener("visibilitychange", handleVisibility);
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible || isHidden || !renderer) return;

      const t = clock.getElapsedTime();
      pointer.x += (pointer.targetX - pointer.x) * 0.04;
      pointer.y += (pointer.targetY - pointer.y) * 0.04;

      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vy = posAttr.getY(i);
        const wave =
          Math.sin(vx * 0.28 + t * 0.55) * 0.45 +
          Math.cos(vy * 0.35 + t * 0.4) * 0.35;
        posAttr.setZ(i, baseZ[i] + wave);
      }
      posAttr.needsUpdate = true;

      camera.position.x = pointer.x * 0.6;
      camera.position.y = 3.2 - pointer.y * 0.35 - scrollProgress * 1.1;
      camera.lookAt(0, -scrollProgress * 0.4, 0);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);

      planeGeo.dispose();
      planeMat.dispose();

      if (renderer) {
        renderer.domElement.removeEventListener(
          "webglcontextlost",
          handleContextLost
        );
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    />
  );
}
