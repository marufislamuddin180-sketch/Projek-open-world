import { X, Compass } from 'lucide-react';
import { REGIONS, type RegionId } from '../engine/terrain';
import { NPC_CURRICULUM } from '../data/learningData';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';

interface WorldMapModalProps {
  onFastTravel: (region: RegionId) => void;
}

const REGION_ORDER: RegionId[] = ['sky', 'academy', 'village', 'forest', 'harbor'];

export function WorldMapModal({ onFastTravel }: WorldMapModalProps) {
  const mapOpen = useGameStore((s) => s.mapOpen);
  const currentRegion = useGameStore((s) => s.currentRegion);
  const playerPos = useGameStore((s) => s.playerPos);
  const completedNpcs = useGameStore((s) => s.completedNpcs);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const setActiveNpcId = useGameStore((s) => s.setActiveNpcId);

  if (!mapOpen) return null;

  // Map expanded world coordinates (-86..86 X, -84..68 Z) into SVG (0..320, 0..250)
  const toMapX = (wx: number) => 160 + wx * 1.62;
  const toMapY = (wz: number) => 136 + wz * 1.54;

  const handleTravel = (region: RegionId) => {
    soundEngine.playPortal();
    setMapOpen(false);
    onFastTravel(region);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2a201a]/48"
      role="dialog"
      aria-modal="true"
      aria-label="World Map and Fast Travel"
    >
      <div className="hud-panel w-full max-w-2xl max-h-[90vh] rounded-xl overflow-hidden flex flex-col animate-ew-in">
        <div className="px-5 py-4 flex items-center justify-between border-b border-[rgba(42,32,26,0.18)] bg-[#f1e8d4]">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#2f6ea6]" />
            <div>
              <h2 className="font-sketch font-bold text-lg text-[#2a201a]">World Map</h2>
              <p className="text-xs text-[#5c4938]">
                Click any region to fast travel instantly · Peta Dunia
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMapOpen(false)}
            aria-label="Close world map"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#2a201a] hover:bg-black/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#f9f3e6]">
          {/* Illustrated Expanded SVG Watercolor Map */}
          <div className="self-start rounded-lg overflow-hidden border-[1.5px] border-[rgba(42,32,26,0.3)] bg-[#cde2ec]">
            <svg viewBox="0 0 320 250" className="w-full h-auto block" role="img" aria-label="English World Region Map">
              {/* Expanded green mainland */}
              <ellipse cx="160" cy="158" rx="146" ry="82" fill="#9cc486" stroke="#4f7045" strokeWidth="2.2" />

              {/* Mystic Forest shifted wider River */}
              <path
                d="M236 88 C228 128 250 156 234 236"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Mystic Grand Stone Bridge */}
              <rect x="228" y="140" width="24" height="9" rx="2" fill="#9c8a72" stroke="#536252" strokeWidth="1" />

              {/* Inter-region connecting roads */}
              <line x1="138" y1="130" x2="106" y2="130" stroke="#e8e0cf" strokeWidth="7" strokeLinecap="round" />
              <line x1="182" y1="144" x2="228" y2="144" stroke="#c8b087" strokeWidth="6" strokeLinecap="round" />
              <path d="M148 156 L138 192 L138 204" fill="none" stroke="#c8b087" strokeWidth="6" strokeLinecap="round" />
              <line x1="74" y1="204" x2="146" y2="204" stroke="#5b6472" strokeWidth="10" strokeLinecap="round" />
              <line x1="74" y1="204" x2="146" y2="204" stroke="#fef3c7" strokeWidth="1.4" strokeDasharray="4 4" />

              {/* Knowledge Academy walled quad */}
              <rect x="52" y="104" width="54" height="52" rx="4" fill="#d9e4f2" stroke="#3b5885" strokeWidth="2" />
              {/* Harmony Village plaza */}
              <circle cx="160" cy="136" r="24" fill="#e5d9be" stroke="#a69574" strokeWidth="1.6" />
              {/* Windmill knoll */}
              <circle cx="204" cy="108" r="10" fill="#6dab4c" stroke="#4f8b37" strokeWidth="1.2" />
              {/* Mystic Ruins sanctuary */}
              <circle cx="268" cy="145" r="14" fill="#6e806b" stroke="#10b981" strokeWidth="1.4" />
              {/* Modern City clock plaza */}
              <circle cx="72" cy="204" r="10" fill="#e5d9be" stroke="#a69574" strokeWidth="1.4" />

              {/* Rainbow Sky Stairway (untouched) */}
              <rect x="155" y="76" width="10" height="40" rx="2" fill="#f5c851" stroke="#38bdf8" strokeWidth="1.5" />
              {/* Floating Sky Island (untouched) */}
              <circle cx="160" cy="46" r="34" fill="#eef4fc" stroke="#38bdf8" strokeWidth="2.5" />

              <text x="160" y="49" textAnchor="middle" fontSize="9.2" fontWeight="700" fill="#1e3a5f">
                Sky Island
              </text>
              <text x="79" y="133" textAnchor="middle" fontSize="7.8" fontWeight="700" fill="#1e3a5f">
                Academy
              </text>
              <text x="160" y="139" textAnchor="middle" fontSize="7.4" fontWeight="700" fill="#4b3e2a">
                Village
              </text>
              <text x="114" y="224" textAnchor="middle" fontSize="8.2" fontWeight="700" fill="#1f2933">
                Modern City
              </text>
              <text x="260" y="124" textAnchor="middle" fontSize="7.0" fontWeight="700" fill="#164226">
                Mystic Forest
              </text>

              {/* Player Marker */}
              <circle
                cx={Math.max(18, Math.min(302, toMapX(playerPos.x)))}
                cy={Math.max(18, Math.min(234, toMapY(playerPos.z)))}
                r="6"
                fill="#e05d4f"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </svg>
          </div>

          {/* Region Fast Travel Buttons & Mentor Quick Access */}
          <div className="space-y-2.5">
            {REGION_ORDER.map((rid) => {
              const info = REGIONS[rid];
              const isHere = currentRegion === rid;
              const regionNpcs = NPC_CURRICULUM.filter((n) => n.region === rid);
              return (
                <div
                  key={rid}
                  className={`p-3 rounded-lg border ${
                    isHere
                      ? 'bg-[#eef5fc] border-[#2563a8]'
                      : 'bg-white/90 border-[rgba(112,92,62,0.2)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-[#1f2933] truncate">
                        {info.name}
                      </div>
                      <div className="text-[11px] text-[#5c5344] truncate">
                        {info.nameId}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTravel(rid)}
                      className="px-3 py-1.5 rounded-lg bg-[#e8a825] text-[#1a222b] text-xs font-bold hover:bg-[#f2b83a] whitespace-nowrap cursor-pointer"
                    >
                      {isHere ? 'Re-center' : 'Travel'}
                    </button>
                  </div>
                  {regionNpcs.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {regionNpcs.map((npc) => {
                        const done = completedNpcs.includes(npc.id);
                        return (
                          <button
                            key={npc.id}
                            type="button"
                            onClick={() => {
                              setMapOpen(false);
                              setActiveNpcId(npc.id);
                            }}
                            className="text-[11px] font-semibold text-[#1c4b82] hover:underline cursor-pointer"
                          >
                            Talk: {npc.name} {done ? '★' : ''}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
