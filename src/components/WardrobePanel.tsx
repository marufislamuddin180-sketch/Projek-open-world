import { useState } from 'react';
import { Check, Coins, Lock, Palette, ShoppingBag, Sparkles, X } from 'lucide-react';
import {
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_COLORS,
  SHOP_COSMETICS,
  SKIN_TONES,
  type BackpackStyle,
  type CosmeticItem,
} from '../data/cosmeticsData';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';

const CLOAK_COLORS: ReadonlyArray<{ label: string; hex: number; css: string }> = [
  { label: 'Crimson', hex: 0xe05d4f, css: '#e05d4f' },
  { label: 'Sky', hex: 0x2563eb, css: '#2563eb' },
  { label: 'Gold', hex: 0xd9921c, css: '#d9921c' },
  { label: 'Emerald', hex: 0x2f855a, css: '#2f855a' },
  { label: 'Violet', hex: 0x6d4aff, css: '#6d4aff' },
  { label: 'Teal', hex: 0x0e7490, css: '#0e7490' },
  { label: 'Sakura', hex: 0xe67da5, css: '#e67da5' },
  { label: 'Snow', hex: 0xf1f5f9, css: '#f1f5f9' },
];

const BACKPACK_OPTIONS: ReadonlyArray<{ id: BackpackStyle; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'explorer', label: 'Explorer' },
  { id: 'satchel', label: 'Satchel' },
  { id: 'wings', label: 'Wings' },
];

export function WardrobePanel() {
  const wardrobeOpen = useGameStore((s) => s.wardrobeOpen);
  const setWardrobeOpen = useGameStore((s) => s.setWardrobeOpen);
  const appearance = useGameStore((s) => s.appearance);
  const coins = useGameStore((s) => s.coins);
  const unlockedCosmetics = useGameStore((s) => s.unlockedCosmetics);
  const updateAppearance = useGameStore((s) => s.updateAppearance);
  const purchaseCosmetic = useGameStore((s) => s.purchaseCosmetic);

  const [tab, setTab] = useState<'look' | 'shop'>('look');

  if (!wardrobeOpen) return null;

  const isEquipped = (item: CosmeticItem): boolean => {
    if (item.slot === 'backpack') return appearance.backpackStyle === item.value;
    return appearance.accessory === item.value;
  };

  const handleShopClick = (item: CosmeticItem) => {
    soundEngine.unlock();
    const owned = unlockedCosmetics.includes(item.id) || item.starter;
    if (owned) {
      if (item.slot === 'backpack') {
        const next = appearance.backpackStyle === item.value ? 'none' : (item.value as BackpackStyle);
        updateAppearance({ backpackStyle: next }, true);
      } else {
        const next = appearance.accessory === item.value ? 'none' : (item.value as typeof appearance.accessory);
        updateAppearance({ accessory: next }, true);
      }
      soundEngine.playInteract();
      return;
    }
    const res = purchaseCosmetic(item.id);
    if (res.ok) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playWrong();
    }
  };

  return (
    <aside
      role="dialog"
      aria-label="Character Wardrobe & Shop"
      data-testid="wardrobe-panel"
      className="fixed z-30 pointer-events-auto animate-ew-slide inset-x-2 bottom-2 max-h-[54vh] sm:inset-x-auto sm:top-3 sm:right-3 sm:bottom-3 sm:max-h-none sm:w-[336px] hud-panel rounded-xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[rgba(42,32,26,0.18)] flex items-center justify-between gap-2 bg-[#f1e8d4]/90">
        <div className="min-w-0">
          <h2 className="font-sketch font-bold text-base text-[#2a201a] leading-tight">
            Wardrobe &amp; Shop
          </h2>
          <p className="text-[11px] text-[#5c4938] truncate">
            Drag left screen to spin your character
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            data-testid="wardrobe-coins"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#fef3c7] border border-[#d9921c]/40 text-xs font-bold text-[#9a6309] tabular-nums"
          >
            <Coins className="w-3.5 h-3.5" />
            {coins}
          </span>
          <button
            type="button"
            onClick={() => setWardrobeOpen(false)}
            aria-label="Close Wardrobe"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-[#334155] hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-1 p-2 border-b border-[#bfa982]/30">
        <button
          type="button"
          onClick={() => setTab('look')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            tab === 'look'
              ? 'bg-[#2563a8] text-white shadow-sm'
              : 'text-[#3f4b58] hover:bg-black/5'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          Look
        </button>
        <button
          type="button"
          onClick={() => setTab('shop')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            tab === 'shop'
              ? 'bg-[#c77d19] text-white shadow-sm'
              : 'text-[#3f4b58] hover:bg-black/5'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          Shop ({SHOP_COSMETICS.length})
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {tab === 'look' ? (
          <>
            {/* Hairstyle */}
            <section>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6e5a3c] mb-1.5">
                Hairstyle
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {HAIR_STYLES.map((hs) => {
                  const active = appearance.hairStyle === hs.id;
                  return (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playInteract();
                        updateAppearance({ hairStyle: hs.id }, true);
                      }}
                      className={`px-2 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2563a8] text-white border-[#1d4e89]'
                          : 'bg-white/60 text-[#26323f] border-[#bfa982]/50 hover:bg-white'
                      }`}
                    >
                      {hs.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Hair Color */}
            <section>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6e5a3c] mb-1.5">
                Hair Color
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {HAIR_COLORS.map((c) => {
                  const active = appearance.hairColor === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      aria-label={`Hair color ${c.label}`}
                      onClick={() => {
                        soundEngine.playInteract();
                        updateAppearance({ hairColor: c.hex }, true);
                      }}
                      className={`h-7 w-full rounded-md border transition-transform cursor-pointer ${
                        active ? 'ring-2 ring-[#2563a8] scale-105 border-white' : 'border-black/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.css }}
                    />
                  );
                })}
              </div>
            </section>

            {/* Outfit Color */}
            <section>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6e5a3c] mb-1.5">
                Outfit Color
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {OUTFIT_COLORS.map((c) => {
                  const active = appearance.outfitColor === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      aria-label={`Outfit color ${c.label}`}
                      onClick={() => {
                        soundEngine.playInteract();
                        updateAppearance({ outfitColor: c.hex }, true);
                      }}
                      className={`h-7 w-full rounded-md border transition-transform cursor-pointer ${
                        active ? 'ring-2 ring-[#2563a8] scale-105 border-white' : 'border-black/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.css }}
                    />
                  );
                })}
              </div>
            </section>

            {/* Cape / Scarf Color */}
            <section>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6e5a3c] mb-1.5">
                Cape &amp; Scarf
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {CLOAK_COLORS.map((c) => {
                  const active = appearance.cloakColor === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      aria-label={`Cape color ${c.label}`}
                      onClick={() => {
                        soundEngine.playInteract();
                        updateAppearance({ cloakColor: c.hex }, true);
                      }}
                      className={`h-7 w-full rounded-md border transition-transform cursor-pointer ${
                        active ? 'ring-2 ring-[#2563a8] scale-105 border-white' : 'border-black/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.css }}
                    />
                  );
                })}
              </div>
            </section>

            {/* Skin Tone */}
            <section>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6e5a3c] mb-1.5">
                Skin Tone
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {SKIN_TONES.map((t) => {
                  const active = appearance.skinTone.toLowerCase() === t.css.toLowerCase();
                  return (
                    <button
                      key={t.css}
                      type="button"
                      title={t.label}
                      aria-label={`Skin tone ${t.label}`}
                      onClick={() => {
                        soundEngine.playInteract();
                        updateAppearance({ skinTone: t.css }, true);
                      }}
                      className={`h-7 w-full rounded-md border transition-transform cursor-pointer ${
                        active ? 'ring-2 ring-[#2563a8] scale-105 border-white' : 'border-black/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: t.css }}
                    />
                  );
                })}
              </div>
            </section>

            {/* Backpack Style */}
            <section>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6e5a3c] mb-1.5">
                Backpack
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {BACKPACK_OPTIONS.map((bp) => {
                  const active = appearance.backpackStyle === bp.id;
                  return (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playInteract();
                        updateAppearance({ backpackStyle: bp.id }, true);
                      }}
                      className={`px-2 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2563a8] text-white border-[#1d4e89]'
                          : 'bg-white/60 text-[#26323f] border-[#bfa982]/50 hover:bg-white'
                      }`}
                    >
                      {bp.label}
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <div className="space-y-2">
            {SHOP_COSMETICS.map((item) => {
              const owned = unlockedCosmetics.includes(item.id) || Boolean(item.starter);
              const equipped = isEquipped(item);
              const canAfford = coins >= item.price;

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!owned && !canAfford}
                  onClick={() => handleShopClick(item)}
                  className={`w-full text-left rounded-xl p-2.5 border transition-colors flex items-center gap-3 ${
                    equipped
                      ? 'bg-[#e8f1fb] border-[#2563a8]'
                      : owned
                        ? 'bg-white/70 border-[#bfa982]/50 hover:bg-white cursor-pointer'
                        : canAfford
                          ? 'bg-white/60 border-[#d9921c]/50 hover:bg-[#fffbeb] cursor-pointer'
                          : 'bg-black/5 border-[#bfa982]/30 opacity-65 cursor-not-allowed'
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-lg border border-black/15 shrink-0 flex items-center justify-center shadow-inner"
                    style={{ backgroundColor: item.swatchHex }}
                  >
                    {equipped ? (
                      <Check className="w-5 h-5 text-white drop-shadow" />
                    ) : item.starter ? (
                      <Sparkles className="w-4 h-4 text-white drop-shadow" />
                    ) : !owned ? (
                      <Lock className="w-4 h-4 text-white/90 drop-shadow" />
                    ) : null}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1f2933] truncate">
                        {item.name}
                      </span>
                      <span
                        className={`text-[11px] font-bold shrink-0 tabular-nums ${
                          equipped
                            ? 'text-[#2563a8]'
                            : owned
                              ? 'text-[#2d7a4f]'
                              : canAfford
                                ? 'text-[#9a6309]'
                                : 'text-[#64748b]'
                        }`}
                      >
                        {equipped
                          ? 'Equipped'
                          : owned
                            ? item.starter
                              ? 'Free'
                              : 'Owned'
                            : `${item.price}g`}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5c6875] truncate">
                      {item.nameId} · {item.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
