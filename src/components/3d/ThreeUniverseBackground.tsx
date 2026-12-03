import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface Props {
  theme: 'cartoon' | 'superhero' | 'career';
  className?: string;
}

export const ThreeUniverseBackground: React.FC<Props> = ({ theme, className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setFallback(true);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        55,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        100
      );
      camera.position.z = 14;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Soft bright pastel palettes for all three worlds (no dark/neon tones)
      const palette =
        theme === 'cartoon'
          ? [0xfbbf24, 0x7dd3fc, 0xf9a8d4, 0x6ee7b7, 0xc4b5fd]
          : theme === 'superhero'
            ? [0x93c5fd, 0xc4b5fd, 0xa5f3fc, 0xa7f3d0, 0xfed7aa]
            : [0xddd6fe, 0xbae6fd, 0xfde68a, 0xbbf7d0, 0xfecdd3];

      const meshes: { mesh: THREE.Mesh; speed: number; offset: number }[] = [];
      const geometries = [
        new THREE.IcosahedronGeometry(0.6, 0),
        new THREE.SphereGeometry(0.48, 16, 16),
        new THREE.TorusGeometry(0.5, 0.14, 10, 24),
      ];

      const count = window.innerWidth < 768 ? 8 : 14;
      for (let i = 0; i < count; i++) {
        const geo = geometries[i % geometries.length];
        const mat = new THREE.MeshStandardMaterial({
          color: palette[i % palette.length],
          roughness: 0.45,
          metalness: 0.1,
          transparent: true,
          opacity: 0.55,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(
          (Math.random() - 0.5) * 22,
          (Math.random() - 0.5) * 11,
          (Math.random() - 0.5) * 5
        );
        scene.add(mesh);
        meshes.push({ mesh, speed: 0.28 + Math.random() * 0.4, offset: Math.random() * Math.PI * 2 });
      }

      const ambient = new THREE.AmbientLight(0xffffff, 1.15);
      const dir = new THREE.DirectionalLight(0xffffff, 0.9);
      dir.position.set(5, 8, 10);
      scene.add(ambient, dir);

      let mouseX = 0;
      let mouseY = 0;
      const onPointerMove = (e: PointerEvent) => {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 1.1;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 0.7;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const onResize = () => {
        if (!container || !renderer) return;
        camera.aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
      };
      window.addEventListener('resize', onResize);

      const clock = new THREE.Clock();
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        meshes.forEach((item) => {
          item.mesh.rotation.x += 0.004 * item.speed;
          item.mesh.rotation.y += 0.005 * item.speed;
          item.mesh.position.y += Math.sin(t * item.speed + item.offset) * 0.005;
        });
        camera.position.x += (mouseX - camera.position.x) * 0.03;
        camera.position.y += (-mouseY - camera.position.y) * 0.03;
        camera.lookAt(0, 0, 0);
        renderer?.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        geometries.forEach((g) => g.dispose());
        meshes.forEach((m) => (m.mesh.material as THREE.Material).dispose());
        renderer?.dispose();
      };
    } catch {
      setFallback(true);
    }
  }, [theme]);

  if (fallback) {
    return (
      <div
        className={`pointer-events-none ${className} bg-gradient-to-br ${theme === 'cartoon'
            ? 'from-amber-100/50 via-sky-100/50 to-pink-100/50'
            : theme === 'superhero'
              ? 'from-sky-100/60 via-purple-50/50 to-emerald-50/50'
              : 'from-violet-100/50 via-amber-50/50 to-sky-100/50'
          }`}
      />
    );
  }

  return <div ref={containerRef} className={`pointer-events-none ${className}`} aria-hidden="true" />;
};
