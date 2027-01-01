import { useMemo } from 'react';
import { useGameStore } from '../store/gameStore';
import { NPC_PLACEMENTS, REGIONS, type RegionId } from '../engine/terrain';

const WORLD_SPAN_X = 84;
const WORLD_SPAN_Z = 76;
const CENTER_Z = -4;
const MAP_R = 45;

function project(wx: number, wz: number): { x: number; y: number } {
  const nx = wx / WORLD_SPAN_X;
  const nz = (wz - CENTER_Z) / WORLD_SPAN_Z;
  return {
    x: 50 + Math.max(-0.92, Math.min(0.92, nx)) * MAP_R,
    y: 50 + Math.max(-0.92, Math.min(0.92, nz)) * MAP_R,
  };
}

const REGION_DOTS: ReadonlyArray<{ id: RegionId; label: string; color: string; x: number; z: number; r: number }> = [
  { id: 'village', label: 'V', color: '#e6b85c', x: 0, z: 2, r: 8.5 },
  { id: 'academy', label: 'A', color: '#8b5cf6', x: -50, z: -4, r: 8.5 },
  { id: 'forest', label: 'F', color: '#2f855a', x: 64, z: 6, r: 8.5 },
  { id: 'harbor', label: 'C', color: '#e05d4f', x: -28, z: 44, r: 8.5 },
  { id: 'sky', label: 'S', color: '#38bdf8', x: 0, z: -58, r: 8.5 },
];

export function Minimap() {
  const playerPos = useGameStore((s) => s.playerPos);
  const playerYaw = useGameStore((s) => s.playerYaw);
  const visitedRegions = useGameStore((s) => s.visitedRegions);
  const completedNpcs = useGameStore((s) => s.completedNpcs);
  const wardrobeOpen = useGameStore((s) => s.wardrobeOpen);
  const setMapOpen = useGameStore((s) => s.setMapOpen);

  const playerPt = project(playerPos.x, playerPos.z);

  const activeQuest = useMemo(() => {
    let best: (typeof NPC_PLACEMENTS)[number] | null = null;
    let bestDist = Infinity;
    for (const npc of NPC_PLACEMENTS) {
      if (completedNpcs.includes(npc.id)) continue;
      const d = Math.hypot(npc.position.x - playerPos.x, npc.position.z - playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        best = npc;
      }
    }
    return best;
  }, [completedNpcs, playerPos.x, playerPos.z]);

  if (wardrobeOpen) return null;

  const questPt = activeQuest ? project(activeQuest.position.x, activeQuest.position.z) : null;
  const headingDeg = (Math.PI - playerYaw) * (180 / Math.PI);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.currentTarget.blur();
        setMapOpen(true);
      }}
      title="Open World Map"
      aria-label="Minimap compass — click to open full world map"
      data-testid="minimap"
      className="pointer-events-auto relative mt-2 w-[96px] h-[96px] sm:w-[112px] sm:h-[112px] rounded-full hud-panel p-1 overflow-hidden cursor-pointer hover:scale-[1.03] transition-transform"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full rounded-full bg-[#e3eef2]/92">
        <defs>
          <clipPath id="ewMinimapClip">
            <circle cx="50" cy="50" r="48" />
          </clipPath>
        </defs>
        <g clipPath="url(#ewMinimapClip)">
          {/* Expanded mainland watercolor wash */}
          <ellipse cx="50" cy="58" rx="45" ry="38" fill="#9cc486" fillOpacity="0.62" stroke="#537a49" strokeWidth="0.9" strokeOpacity="0.55" />

          {/* Mystic River cerulean wash */}
          <path
            d="M 75 18 Q 71 42 78 60 T 72 98"
            fill="none"
            stroke="#59a6c9"
            strokeWidth="4.2"
            strokeLinecap="round"
            opacity="0.88"
          />

          {/* Sepia-edged connecting roads */}
          <line x1="50" y1="53" x2="23" y2="50" stroke="#e9e0cc" strokeWidth="2.4" />
          <line x1="50" y1="53" x2="84" y2="56" stroke="#cfb68e" strokeWidth="2.2" />
          <path d="M 46 60 L 42 78 L 22 78" fill="none" stroke="#6f655c" strokeWidth="2.6" strokeLinecap="round" />

          {/* Rainbow Stairway path */}
          <line x1="50" y1="48" x2="50" y2="24" stroke="#d9942a" strokeWidth="2.4" strokeDasharray="2 1.5" />

          {/* 5 Region zones */}
          {REGION_DOTS.map((r) => {
            const p = project(r.x, r.z);
            const visited = visitedRegions.includes(r.id);
            return (
              <g key={r.id}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r.r}
                  fill={r.color}
                  fillOpacity={visited ? 0.58 : 0.28}
                  stroke={visited ? '#ffffff' : '#64748b'}
                  strokeWidth={visited ? 1.2 : 0.8}
                />
                <text
                  x={p.x}
                  y={p.y + 2.4}
                  textAnchor="middle"
                  fontSize="6.4"
                  fontWeight="700"
                  fill="#1e293b"
                >
                  {r.label}
                </text>
              </g>
            );
          })}

          {/* Active Quest Beacon */}
          {questPt && (
            <g>
              <circle
                cx={questPt.x}
                cy={questPt.y}
                r="5.0"
                fill="#fde047"
                fillOpacity="0.45"
                className="animate-ew-pulse"
                style={{ transformOrigin: `${questPt.x}px ${questPt.y}px` }}
              />
              <polygon
                points={`${questPt.x},${questPt.y - 4.0} ${questPt.x + 3.2},${questPt.y} ${questPt.x},${questPt.y + 4.0} ${questPt.x - 3.2},${questPt.y}`}
                fill="#f59e0b"
                stroke="#ffffff"
                strokeWidth="0.9"
              />
            </g>
          )}

          {/* Player Directional Arrow */}
          <g transform={`translate(${playerPt.x}, ${playerPt.y}) rotate(${headingDeg})`}>
            <polygon
              points="0,-5.4 3.8,4.2 0,1.9 -3.8,4.2"
              fill="#2563eb"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>
        </g>

        <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(42,32,26,0.48)" strokeWidth="1.6" />
        <text x="50" y="9.2" textAnchor="middle" fontSize="6.6" fontWeight="800" fill="#2a201a">
          N
        </text>
      </svg>
      <span className="sr-only">
        {activeQuest ? `Nearest quest: ${activeQuest.name} in ${REGIONS[activeQuest.region].name}` : 'All quests complete'}
      </span>
    </button>
  );
}
