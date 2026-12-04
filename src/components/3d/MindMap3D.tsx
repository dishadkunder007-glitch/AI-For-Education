import React, { useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Network, ChevronDown, ChevronRight, Sparkles } from 'lucide-react';
import { MindMapNode } from '../../types';

interface Props {
  chapterTitle: string;
  rootNode: MindMapNode;
}

interface PositionedNode {
  node: MindMapNode;
  x: number;
  y: number;
  z: number;
  depth: number;
  parentPos?: { x: number; y: number; z: number };
}

export const MindMap3D: React.FC<Props> = ({ chapterTitle, rootNode }) => {
  const [rotX, setRotX] = useState(12);
  const [rotY, setRotY] = useState(-16);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedNode, setSelectedNode] = useState<MindMapNode>(rootNode);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const dragState = useRef<{ active: boolean; x: number; y: number; mode: 'rotate' | 'pan' }>({
    active: false,
    x: 0,
    y: 0,
    mode: 'rotate',
  });

  // Compute deterministic 3D coordinates around central node
  const layout = useMemo(() => {
    const items: PositionedNode[] = [];
    const rootPos = { x: 0, y: 0, z: 0 };
    items.push({ node: rootNode, ...rootPos, depth: 0 });

    const topics = collapsedIds[rootNode.id] ? [] : rootNode.children ?? [];
    topics.forEach((topic, tIdx) => {
      const angle = (tIdx / Math.max(1, topics.length)) * Math.PI * 2 - Math.PI / 2;
      const radius = 175;
      const tx = Math.cos(angle) * radius;
      const ty = Math.sin(angle) * radius * 0.72;
      const tz = Math.sin(angle * 2) * 55;
      items.push({ node: topic, x: tx, y: ty, z: tz, depth: 1, parentPos: rootPos });

      const subs = collapsedIds[topic.id] ? [] : topic.children ?? [];
      subs.forEach((sub, sIdx) => {
        const subAngle = angle + (sIdx - (subs.length - 1) / 2) * 0.45;
        const subR = radius + 115;
        const sx = Math.cos(subAngle) * subR;
        const sy = Math.sin(subAngle) * subR * 0.72;
        const sz = tz + (sIdx % 2 === 0 ? 45 : -45);
        items.push({ node: sub, x: sx, y: sy, z: sz, depth: 2, parentPos: { x: tx, y: ty, z: tz } });
      });
    });

    return items;
  }, [rootNode, collapsedIds]);

  const project = (x: number, y: number, z: number) => {
    const radY = (rotY * Math.PI) / 180;
    const radX = (rotX * Math.PI) / 180;

    // Rotate Y
    const x1 = x * Math.cos(radY) - z * Math.sin(radY);
    const z1 = x * Math.sin(radY) + z * Math.cos(radY);
    // Rotate X
    const y2 = y * Math.cos(radX) - z1 * Math.sin(radX);
    const z2 = y * Math.sin(radX) + z1 * Math.cos(radX);

    const perspective = 680 / (680 - z2);
    return {
      sx: 320 + pan.x + x1 * perspective * zoom,
      sy: 210 + pan.y + y2 * perspective * zoom,
      scale: perspective * zoom,
      zDepth: z2,
    };
  };

  const toggleExpand = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Network className="w-5 h-5 text-indigo-600" />
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              Interactive 3D Mind Map — {chapterTitle}
            </h3>
            <p className="text-[11px] text-slate-500">
              Drag to rotate in 3D • Shift+Drag (or Pan) • Click any node for concepts &amp; expand/collapse
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.12).toFixed(2))))}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.12).toFixed(2))))}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setPan((p) => ({ x: p.x - 25, y: p.y }))}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold cursor-pointer"
          >
            ← Pan
          </button>
          <button
            type="button"
            onClick={() => setPan((p) => ({ x: p.x + 25, y: p.y }))}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold cursor-pointer"
          >
            Pan →
          </button>
          <button
            type="button"
            onClick={() => {
              setRotX(12);
              setRotY(-16);
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* 3D Interactive Stage */}
        <div
          className="lg:col-span-8 relative h-[420px] rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 border border-slate-800 overflow-hidden select-none cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            dragState.current = {
              active: true,
              x: e.clientX,
              y: e.clientY,
              mode: e.shiftKey ? 'pan' : 'rotate',
            };
          }}
          onPointerMove={(e) => {
            if (!dragState.current.active) return;
            const dx = e.clientX - dragState.current.x;
            const dy = e.clientY - dragState.current.y;
            dragState.current.x = e.clientX;
            dragState.current.y = e.clientY;
            if (dragState.current.mode === 'pan') {
              setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
            } else {
              setRotY((r) => r + dx * 0.45);
              setRotX((r) => Math.max(-55, Math.min(55, r - dy * 0.45)));
            }
          }}
          onPointerUp={() => {
            dragState.current.active = false;
          }}
          onPointerLeave={() => {
            dragState.current.active = false;
          }}
        >
          {/* SVG Connection Edges */}
          <svg viewBox="0 0 640 420" className="absolute inset-0 w-full h-full pointer-events-none">
            {layout.map((item) => {
              if (!item.parentPos) return null;
              const p1 = project(item.parentPos.x, item.parentPos.y, item.parentPos.z);
              const p2 = project(item.x, item.y, item.z);
              return (
                <line
                  key={`edge-${item.node.id}`}
                  x1={p1.sx}
                  y1={p1.sy}
                  x2={p2.sx}
                  y2={p2.sy}
                  stroke={item.depth === 1 ? '#38bdf8' : '#a78bfa'}
                  strokeWidth={item.depth === 1 ? 2.2 : 1.5}
                  strokeOpacity={0.65}
                  strokeDasharray={item.depth === 2 ? '4 4' : undefined}
                />
              );
            })}
          </svg>

          {/* 3D Projected Nodes */}
          {layout
            .slice()
            .sort((a, b) => project(a.x, a.y, a.z).zDepth - project(b.x, b.y, b.z).zDepth)
            .map((item) => {
              const { sx, sy, scale } = project(item.x, item.y, item.z);
              const isSelected = selectedNode.id === item.node.id;
              const hasChildren = (item.node.children?.length ?? 0) > 0;
              const isCollapsed = !!collapsedIds[item.node.id];

              return (
                <div
                  key={item.node.id}
                  style={{
                    left: `${(sx / 640) * 100}%`,
                    top: `${(sy / 420) * 100}%`,
                    transform: `translate(-50%, -50%) scale(${Math.max(0.65, Math.min(1.25, scale))})`,
                  }}
                  className="absolute z-10"
                >
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedNode(item.node);
                    }}
                    className={`px-3.5 py-2 rounded-2xl border text-xs font-bold shadow-lg cursor-pointer transition flex items-center gap-1.5 whitespace-nowrap ${
                      item.depth === 0
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 border-amber-200'
                        : item.depth === 1
                        ? isSelected
                          ? 'bg-cyan-400 text-slate-950 border-white'
                          : 'bg-indigo-700/95 text-white border-cyan-400/60 hover:bg-indigo-600'
                        : isSelected
                        ? 'bg-violet-400 text-slate-950 border-white'
                        : 'bg-slate-800/95 text-slate-100 border-violet-400/50 hover:bg-slate-700'
                    }`}
                  >
                    <span>{item.node.label}</span>
                    {hasChildren && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpand(item.node.id);
                        }}
                        className="p-0.5 rounded bg-black/20 hover:bg-black/35 cursor-pointer"
                        title={isCollapsed ? 'Expand subtopics' : 'Collapse subtopics'}
                      >
                        {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>

        {/* Selected Node Details Panel */}
        <div className="lg:col-span-4 bg-slate-50 rounded-3xl border border-slate-200 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" /> Selected Concept Node
            </div>
            <h4 className="font-display font-extrabold text-lg text-slate-900">{selectedNode.label}</h4>
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1">
              <div className="text-[11px] font-bold uppercase text-indigo-600">Definition</div>
              <p className="text-xs text-slate-700 leading-relaxed">{selectedNode.definition}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1">
              <div className="text-[11px] font-bold uppercase text-emerald-600">Explanation</div>
              <p className="text-xs text-slate-700 leading-relaxed">{selectedNode.explanation}</p>
            </div>
          </div>

          {(selectedNode.children?.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => toggleExpand(selectedNode.id)}
              className="w-full py-2.5 rounded-xl bg-indigo-700 text-white font-bold text-xs cursor-pointer"
            >
              {collapsedIds[selectedNode.id] ? 'Expand Connected Subtopics' : 'Collapse Connected Subtopics'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
