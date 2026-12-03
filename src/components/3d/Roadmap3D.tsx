import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Lock, CheckCircle2, Sparkles, ZoomIn, ZoomOut, RotateCcw, Compass } from 'lucide-react';
import { RoadmapLevelItem } from '../../types';

interface Props {
  levels: RoadmapLevelItem[];
  unlockedUpTo: number;
  completedLevels: number[];
  mode: 'superhero' | 'career';
  onSelectLevel: (level: RoadmapLevelItem) => void;
}

/** Generate a crisp circular badge texture with the level number inside */
function createLevelBadgeTexture(num: number, state: 'completed' | 'unlocked' | 'locked'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = state === 'completed' ? '#DCFCE7' : state === 'unlocked' ? '#E0F2FE' : '#F1F5F9';
    const ring = state === 'completed' ? '#22C55E' : state === 'unlocked' ? '#38BDF8' : '#94A3B8';
    const textCol = state === 'completed' ? '#166534' : state === 'unlocked' ? '#0369A1' : '#64748B';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    ctx.beginPath();
    ctx.arc(128, 128, 112, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 18;
    ctx.strokeStyle = ring;
    ctx.stroke();

    ctx.fillStyle = textCol;
    ctx.font = 'bold 118px Plus Jakarta Sans, Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 128, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const Roadmap3D: React.FC<Props> = ({
  levels,
  unlockedUpTo,
  completedLevels,
  mode,
  onSelectLevel,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [yaw, setYaw] = useState(0);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [webglOk, setWebglOk] = useState(true);
  const dragRef = useRef<{ active: boolean; lastX: number; moved: boolean }>({
    active: false,
    lastX: 0,
    moved: false,
  });

  const handleCardClick = (lvl: RoadmapLevelItem) => {
    if (lvl.level > unlockedUpTo) {
      setLockedNotice(
        `Level ${lvl.level} is LOCKED! Complete all required chapters and pass the quiz in Level ${lvl.level - 1} first.`
      );
      return;
    }
    setLockedNotice(null);
    onSelectLevel(lvl);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        44,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        100
      );

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const worldGroup = new THREE.Group();
      scene.add(worldGroup);

      // Soft pastel floating particles
      const pCount = 90;
      const pPos = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount * 3; i++) {
        pPos[i] = (Math.random() - 0.5) * 26;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      const pMat = new THREE.PointsMaterial({
        color: 0xa78bfa,
        size: 0.14,
        transparent: true,
        opacity: 0.45,
      });
      scene.add(new THREE.Points(pGeo, pMat));

      const points: THREE.Vector3[] = [];
      const clickableCircles: THREE.Mesh[] = [];
      const circleNodes: { group: THREE.Group; baseY: number; idx: number }[] = [];
      const texturesToDispose: THREE.Texture[] = [];

      const spacing = Math.min(3.3, 13 / Math.max(1, levels.length - 1));

      levels.forEach((lvl, idx) => {
        const x = (idx - (levels.length - 1) / 2) * spacing;
        const y = Math.sin(idx * 1.1) * 0.45;
        const z = idx % 2 === 0 ? 0.65 : -0.65;
        points.push(new THREE.Vector3(x, y, z));

        const isCompleted = completedLevels.includes(lvl.level);
        const isUnlocked = lvl.level <= unlockedUpTo;
        const state: 'completed' | 'unlocked' | 'locked' = isCompleted
          ? 'completed'
          : isUnlocked
          ? 'unlocked'
          : 'locked';

        const nodeGroup = new THREE.Group();
        nodeGroup.position.set(x, y, z);

        // White floating platform base
        const platGeo = new THREE.CylinderGeometry(1.18, 0.95, 0.28, 32);
        const platMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.3,
          metalness: 0.05,
        });
        const platform = new THREE.Mesh(platGeo, platMat);
        platform.position.y = -0.25;
        nodeGroup.add(platform);

        // Pastel outer 3D circular rim
        const discColor = isCompleted ? 0x86efac : isUnlocked ? 0x7dd3fc : 0xe2e8f0;
        const discGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.22, 36);
        const badgeTex = createLevelBadgeTexture(lvl.level, state);
        texturesToDispose.push(badgeTex);

        const sideMat = new THREE.MeshStandardMaterial({
          color: discColor,
          roughness: 0.35,
          metalness: 0.1,
        });
        const topMat = new THREE.MeshBasicMaterial({ map: badgeTex });

        const circleMesh = new THREE.Mesh(discGeo, [sideMat, topMat, sideMat]);
        circleMesh.rotation.x = 0.35; // Tilt gently toward camera so number inside circle is crisp & readable
        circleMesh.userData = { levelIndex: idx };
        nodeGroup.add(circleMesh);
        clickableCircles.push(circleMesh);

        worldGroup.add(nodeGroup);
        circleNodes.push({ group: nodeGroup, baseY: y, idx });
      });

      // Lavender connecting 3D pathway
      if (points.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(points);
        const tubeGeo = new THREE.TubeGeometry(curve, 56, 0.11, 10, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: 0xc4b5fd,
          roughness: 0.35,
          metalness: 0.1,
        });
        const pathway = new THREE.Mesh(tubeGeo, tubeMat);
        pathway.position.y = -0.22;
        worldGroup.add(pathway);
      }

      const ambient = new THREE.AmbientLight(0xffffff, 1.25);
      const dir = new THREE.DirectionalLight(0xffffff, 0.9);
      dir.position.set(4, 9, 8);
      scene.add(ambient, dir);

      // Raycaster for clicking directly on 3D circular level nodes
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      const domEl = renderer.domElement;

      const handleCanvasClick = (ev: MouseEvent) => {
        if (dragRef.current.moved) return;
        const rect = domEl.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickableCircles);
        if (hits.length > 0) {
          const hitIdx = hits[0].object.userData?.levelIndex;
          if (typeof hitIdx === 'number' && levels[hitIdx]) {
            handleCardClick(levels[hitIdx]);
          }
        }
      };
      domEl.addEventListener('click', handleCanvasClick);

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
        worldGroup.rotation.y += (yaw - worldGroup.rotation.y) * 0.08;
        const dist = 12.2 / zoom;
        camera.position.set(0, 4.3 / zoom, dist);
        camera.lookAt(0, -0.1, 0);

        circleNodes.forEach(({ group, baseY, idx }) => {
          group.position.y = baseY + Math.sin(t * 1.6 + idx * 0.8) * 0.09;
        });

        renderer?.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(rafId);
        domEl.removeEventListener('click', handleCanvasClick);
        window.removeEventListener('resize', onResize);
        texturesToDispose.forEach((tx) => tx.dispose());
        pGeo.dispose();
        pMat.dispose();
        renderer?.dispose();
      };
    } catch {
      setWebglOk(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levels, unlockedUpTo, completedLevels, mode, zoom, yaw]);

  return (
    <div className="rounded-3xl bg-white text-slate-900 border border-indigo-100 shadow-lg overflow-hidden">
      {/* Light Header & 3D Camera Controls */}
      <div className="px-6 py-4 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-sky-50 via-white to-purple-50">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-extrabold text-base sm:text-lg text-slate-900">
              {mode === 'superhero' ? '3D Academic Learning Roadmap' : '3D PUC Academic Learning Roadmap'}
            </h2>
            <p className="text-[11px] text-slate-500">
              Click any 3D numbered circle or card below • Drag to orbit • Complete each level’s quiz to unlock the next
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-sky-50 text-slate-700 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-sky-50 text-slate-700 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setYaw(0);
            }}
            className="px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset View
          </button>
        </div>
      </div>

      {/* Bright Light-Themed 3D Canvas */}
      <div
        className="relative h-64 sm:h-72 w-full bg-gradient-to-b from-sky-100/80 via-purple-50/70 to-amber-50/50 cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          dragRef.current = { active: true, lastX: e.clientX, moved: false };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.lastX;
          if (Math.abs(dx) > 4) dragRef.current.moved = true;
          dragRef.current.lastX = e.clientX;
          setYaw((y) => Math.max(-0.85, Math.min(0.85, y + dx * 0.006)));
        }}
        onPointerUp={() => {
          setTimeout(() => {
            dragRef.current.active = false;
            dragRef.current.moved = false;
          }, 30);
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
        }}
      >
        {webglOk ? (
          <div ref={mountRef} className="w-full h-full" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
            3D Connected Learning Pathway Active
          </div>
        )}
        <div className="absolute bottom-3 left-4 text-[11px] font-bold text-slate-700 bg-white/90 px-3 py-1 rounded-full border border-indigo-100 shadow-sm">
          Unlocked: Level 1 – {unlockedUpTo} of {levels.length}
        </div>
      </div>

      {/* Locked Level Feedback */}
      {lockedNotice && (
        <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{lockedNotice}</span>
        </div>
      )}

      {/* Pastel Connected Level Selector Strip */}
      <div className="p-6 grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5 bg-slate-50/50">
        {levels.map((lvl) => {
          const isCompleted = completedLevels.includes(lvl.level);
          const isUnlocked = lvl.level <= unlockedUpTo;
          return (
            <button
              key={lvl.level}
              type="button"
              onClick={() => handleCardClick(lvl)}
              className={`text-left rounded-2xl p-4 border-2 transition cursor-pointer flex flex-col justify-between shadow-sm ${
                isCompleted
                  ? 'bg-emerald-50 border-emerald-300 hover:border-emerald-400'
                  : isUnlocked
                  ? 'bg-sky-50 border-sky-300 hover:border-indigo-400 hover:-translate-y-1'
                  : 'bg-slate-100 border-slate-200 opacity-75 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`w-8 h-8 rounded-full inline-flex items-center justify-center font-display font-extrabold text-sm border-2 ${
                      isCompleted
                        ? 'bg-emerald-200 border-emerald-500 text-emerald-900'
                        : isUnlocked
                        ? 'bg-sky-200 border-sky-500 text-sky-900'
                        : 'bg-slate-200 border-slate-400 text-slate-600'
                    }`}
                  >
                    {lvl.level}
                  </span>
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : isUnlocked ? (
                    <Sparkles className="w-4 h-4 text-sky-600" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-400" />
                  )}
                </div>

                {/* Strict PUC Rule: show Level N only (no career titles in roadmap) */}
                <h3 className="font-display font-bold text-sm text-slate-900">
                  {mode === 'career' ? `Level ${lvl.level}` : lvl.title}
                </h3>
                <p className="text-[11px] text-slate-600 mt-1">{lvl.subtitle}</p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex items-center justify-between text-[11px]">
                <span className={isUnlocked ? 'text-indigo-700 font-bold' : 'text-slate-500 font-semibold'}>
                  {isCompleted ? 'Completed ✓' : isUnlocked ? 'Open Level →' : 'Locked 🔒'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
