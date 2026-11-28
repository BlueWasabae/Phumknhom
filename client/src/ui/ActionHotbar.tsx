import React, { useEffect, useState } from 'react';
import type { ItemRarity, PlayerState, ZoneType } from '@shared/types';
import { STREET_SNACKS, countInventoryAnyQuality } from '../data/recipes';
import { ITEM_CATALOG } from '../data/items';
import { KHMER_SIGNATURE_SKILLS } from '../game/animations/ClassCombatVFX';
import {
  EventBus,
  type MobilityCooldownPayload,
  type SignatureSkillHudPayload,
} from '../game/EventBus';
import { soundManager } from '../game/systems/SoundManager';
import { Backpack, Map as MapIcon } from 'lucide-react';

interface ActionHotbarProps {
  player: PlayerState;
  zone: ZoneType;
  now: number;
  touchUiEnabled: boolean;
  compact?: boolean;
  sigSkillState: SignatureSkillHudPayload | null;
  onEatQuickSlot: (slotIndex: 0 | 1 | 2) => void;
  onOpenInventory: () => void;
  onOpenWorldMap: () => void;
  onOpenArtisanWorkshop?: () => void;
  onToggleMount?: () => void;
  onOpenEmoteWheel?: () => void;
}

const RARITY_BORDER: Record<ItemRarity, string> = {
  common: 'rarity-border-common',
  uncommon: 'rarity-border-uncommon',
  rare: 'rarity-border-rare',
  epic: 'rarity-border-epic',
  legendary: 'rarity-border-legendary',
  mythic: 'rarity-border-mythic',
  ancient: 'rarity-border-ancient',
};

interface SkillOrbProps {
  hotkey: string;
  label: string;
  icon: string;
  ringColor: string;
  sizeClass: string;
  readyAt: number;
  cooldownMs: number;
  now: number;
  pulseWhenReady?: boolean;
  onClick: () => void;
}

const SkillOrb: React.FC<SkillOrbProps> = ({
  hotkey,
  label,
  icon,
  ringColor,
  sizeClass,
  readyAt,
  cooldownMs,
  now,
  pulseWhenReady = false,
  onClick,
}) => {
  const remMs = Math.max(0, readyAt - now);
  const ready = remMs <= 0;
  const pct = ready ? 1 : Math.max(0, 1 - remMs / Math.max(1, cooldownMs));
  const r = 17;
  const circ = 2 * Math.PI * r;

  return (
    <button
      type="button"
      onClick={onClick}
      title={`${label} [${hotkey}]${ready ? ' — Ready' : ` (${(remMs / 1000).toFixed(1)}s)`}`}
      className={`relative ${sizeClass} rounded-full bg-[#16110e]/90 backdrop-blur-md border border-[#d4af37]/55 flex items-center justify-center transition duration-150 active:scale-95 hover:border-[#f7dc84] cursor-pointer shrink-0 ${
        ready && pulseWhenReady ? 'angkor-orb-ready' : 'shadow-[0_6px_18px_rgba(0,0,0,0.55)]'
      }`}
    >
      <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 40 40">
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.10)"
          strokeWidth="2.8"
        />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke={ready ? ringColor : 'rgba(148,163,184,0.65)'}
          strokeWidth="2.8"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct)}
          strokeLinecap="round"
        />
      </svg>
      <span className={`relative leading-none ${ready ? 'opacity-100' : 'opacity-45'}`}>{icon}</span>
      {!ready && (
        <span className="absolute inset-0 flex items-center justify-center font-mono font-black text-[10px] text-white drop-shadow-[0_1px_3px_#000] angkor-tabular">
          {(remMs / 1000).toFixed(1)}
        </span>
      )}
      <span className="absolute -bottom-1.5 px-1 py-0.2 rounded bg-[#16110e] border border-[#d4af37]/60 text-[8px] font-mono font-bold text-[#f7dc84] leading-none">
        {hotkey}
      </span>
    </button>
  );
};

/**
 * Update 3.8 — Sleek Bottom-Center Action Hotbar (6 Slots: 1–6) + 3 Glowing Skill/Mobility Orbs (Q / Shift / R)
 * + Quick-Toggle Pills (V Mount, Z Emotes, B Bag).
 */
export const ActionHotbar: React.FC<ActionHotbarProps> = ({
  player,
  zone,
  now,
  touchUiEnabled,
  compact = false,
  sigSkillState,
  onEatQuickSlot,
  onOpenInventory,
  onOpenWorldMap,
  onOpenArtisanWorkshop,
  onToggleMount,
  onOpenEmoteWheel,
}) => {
  const [mobility, setMobility] = useState<MobilityCooldownPayload>({});

  useEffect(() => {
    const unsub = EventBus.on('combat:mobilityCooldowns', (payload) => {
      setMobility((prev) => ({ ...prev, ...payload }));
    });
    return unsub;
  }, []);

  // Keyboard shortcuts for Hotbar slots 4, 5, 6 (1, 2, 3 are already handled in App.tsx)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '4') {
        soundManager.playSfx('click');
        onOpenInventory();
      } else if (e.key === '5') {
        soundManager.playSfx('click');
        if (onOpenArtisanWorkshop) onOpenArtisanWorkshop();
        else onOpenInventory();
      } else if (e.key === '6') {
        soundManager.playSfx('click');
        onOpenWorldMap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpenInventory, onOpenArtisanWorkshop, onOpenWorldMap]);

  const sigDef = KHMER_SIGNATURE_SKILLS[player.activeClass];
  const sigReadyAt =
    sigSkillState && sigSkillState.classId === player.activeClass ? sigSkillState.readyAt : 0;

  const weaponRarity: ItemRarity = ITEM_CATALOG[player.weapon.id]?.rarity ?? 'rare';
  const artisanCount = player.inventory
    .filter((i) => i.itemId.startsWith('artisan_'))
    .reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div
      className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[98vw] ${
        touchUiEnabled ? 'bottom-[198px] sm:bottom-4' : 'bottom-3'
      }`}
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        {/* 6-Slot Angkor Glass Action Hotbar */}
        <div className="angkor-glass px-1.5 py-1 sm:px-2 sm:py-1.5 rounded-2xl flex items-center gap-1 sm:gap-1.5">
          {/* Slots 1–3: Quick-Snacks */}
          {([0, 1, 2] as const).map((slotIdx) => {
            const snackId = player.quickSnackSlots[slotIdx];
            const snack = snackId ? STREET_SNACKS[snackId] : null;
            const qty = snackId ? countInventoryAnyQuality(player.inventory, snackId) : 0;
            const rarityBorder = snack && qty > 0 ? 'rarity-border-uncommon' : 'border-white/10';
            return (
              <button
                key={`slot_${slotIdx}`}
                type="button"
                onClick={() => onEatQuickSlot(slotIdx)}
                title={
                  snack
                    ? `[${slotIdx + 1}] ${snack.name} — ${snack.villageSummary}`
                    : `[${slotIdx + 1}] Empty Quick-Snack Slot`
                }
                className={`relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl border bg-[#1f1712]/90 hover:bg-[#2d221b] flex flex-col items-center justify-center transition duration-150 active:scale-95 cursor-pointer ${rarityBorder}`}
              >
                <span className="absolute -top-1.5 -left-1 w-4 h-4 rounded-md bg-gradient-to-b from-[#f7dc84] to-[#b8861e] text-[#16110e] font-mono text-[9px] font-black flex items-center justify-center shadow">
                  {slotIdx + 1}
                </span>
                <span className={`text-sm sm:text-base leading-none ${qty > 0 ? 'opacity-100' : 'opacity-40'}`}>
                  {snack ? snack.icon : '🍽️'}
                </span>
                <span className="text-[8px] sm:text-[9px] font-mono font-bold text-[#f7dc84] leading-none mt-0.5 angkor-tabular">
                  ×{qty}
                </span>
              </button>
            );
          })}

          <span className="w-px h-6 sm:h-7 bg-[#d4af37]/25" />

          {/* Slot 4: Equipped Weapon */}
          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click');
              onOpenInventory();
            }}
            title={`[4] Weapon: ${player.weapon.name} (+${player.weapon.upgradeLevel}) — Click to Manage Gear`}
            className={`relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl border bg-[#1f1712]/90 hover:bg-[#2d221b] flex flex-col items-center justify-center transition duration-150 active:scale-95 cursor-pointer ${RARITY_BORDER[weaponRarity]}`}
          >
            <span className="absolute -top-1.5 -left-1 w-4 h-4 rounded-md bg-[#2a2019] border border-[#d4af37]/60 text-[#f7dc84] font-mono text-[9px] font-bold flex items-center justify-center">
              4
            </span>
            <span className="text-sm sm:text-base leading-none">⚔️</span>
            <span className="text-[8px] font-mono font-bold text-amber-200 leading-none mt-0.5 angkor-tabular">
              +{player.weapon.upgradeLevel}
            </span>
          </button>

          {/* Slot 5: Artisan Craft Goods / Buffs */}
          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click');
              if (onOpenArtisanWorkshop) onOpenArtisanWorkshop();
              else onOpenInventory();
            }}
            title="[5] Khmer Artisan Workshops & Buffs"
            className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl border rarity-border-rare bg-[#1f1712]/90 hover:bg-[#2d221b] flex flex-col items-center justify-center transition duration-150 active:scale-95 cursor-pointer"
          >
            <span className="absolute -top-1.5 -left-1 w-4 h-4 rounded-md bg-[#2a2019] border border-[#d4af37]/60 text-[#f7dc84] font-mono text-[9px] font-bold flex items-center justify-center">
              5
            </span>
            <span className="text-sm sm:text-base leading-none">🏺</span>
            <span className="text-[8px] sm:text-[9px] font-mono font-bold text-sky-200 leading-none mt-0.5 angkor-tabular">
              {artisanCount}
            </span>
          </button>

          {/* Slot 6: Magic Mirror / Fast Travel */}
          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click');
              onOpenWorldMap();
            }}
            title="[6] Magic Mirror & World Map [M]"
            className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl border rarity-border-epic bg-[#1f1712]/90 hover:bg-[#2d221b] flex flex-col items-center justify-center transition duration-150 active:scale-95 cursor-pointer"
          >
            <span className="absolute -top-1.5 -left-1 w-4 h-4 rounded-md bg-[#2a2019] border border-[#d4af37]/60 text-[#f7dc84] font-mono text-[9px] font-bold flex items-center justify-center">
              6
            </span>
            <MapIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-300" />
            <span className="text-[8px] font-display font-bold text-purple-200 leading-none mt-0.5">
              MAP
            </span>
          </button>
        </div>

        {/* 3 Glowing Circular Skill / Mobility Orbs: Q Grapple, Shift Dash, R Signature */}
        {!compact && (
          <div className="hidden md:flex items-center gap-2 pl-1">
            <SkillOrb
              hotkey="Q"
              label="Bamboo Vine Grapple"
              icon="🌿"
              ringColor="#10b981"
              sizeClass="w-10 h-10 text-base"
              readyAt={mobility.grappleReadyAt ?? 0}
              cooldownMs={mobility.grappleCooldownMs ?? 950}
              now={now}
              onClick={() => EventBus.emit('input:grapple')}
            />
            <SkillOrb
              hotkey="Shift"
              label="Combat Dash"
              icon="💨"
              ringColor="#22d3ee"
              sizeClass="w-10 h-10 text-base"
              readyAt={mobility.dashReadyAt ?? 0}
              cooldownMs={mobility.dashCooldownMs ?? 1200}
              now={now}
              onClick={() => EventBus.emit('input:dash')}
            />
            <SkillOrb
              hotkey="R"
              label={`${sigDef.name} (${sigDef.khmerName})`}
              icon={sigDef.icon}
              ringColor="#facc15"
              sizeClass="w-12 h-12 text-lg"
              readyAt={sigReadyAt}
              cooldownMs={sigDef.cooldownMs}
              now={now}
              pulseWhenReady
              onClick={() => EventBus.emit('input:signatureSkill')}
            />
          </div>
        )}

        {/* Quick-Toggle Pills: V Mount, Z Emotes, B Bag */}
        <div className="hidden lg:flex items-center gap-1">
          {zone === 'overworld' && onToggleMount && (
            <button
              type="button"
              onClick={onToggleMount}
              title="Toggle Khmer Mount [V]"
              className={`angkor-glass-btn px-2 py-1.5 rounded-xl font-display font-bold text-[10px] flex items-center gap-1 cursor-pointer ${
                player.activeMount ? '!border-emerald-400/80 text-emerald-200' : ''
              }`}
            >
              <span>{player.activeMount ? '🐎' : '☁️'}</span>
              <span>V</span>
            </button>
          )}
          {onOpenEmoteWheel && (
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click');
                onOpenEmoteWheel();
              }}
              title="Khmer Emotes & Dances [Z]"
              className="angkor-glass-btn px-2 py-1.5 rounded-xl font-display font-bold text-[10px] flex items-center gap-1 cursor-pointer"
            >
              <span>🪷</span>
              <span>Z</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click');
              onOpenInventory();
            }}
            title="Bag & Equipment [B]"
            className="angkor-glass-btn px-2 py-1.5 rounded-xl font-display font-bold text-[10px] flex items-center gap-1 cursor-pointer"
          >
            <Backpack className="w-3.5 h-3.5 text-[#f7dc84]" />
            <span>B</span>
          </button>
        </div>
      </div>
    </div>
  );
};
