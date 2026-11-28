import React, { useRef, useState } from 'react';
import type { ZoneType } from '@shared/types';
import { EventBus, type BossHudPayload } from '../game/EventBus';

interface MobileControlsProps {
  visible: boolean;
  zone: ZoneType;
  nearPortal: boolean;
  bossHud?: BossHudPayload | null;
  equippedWeaponId?: string | null;
}

/**
 * Update 3.8 — Ergonomic Angkor Glass & Gold Mobile Thumb Arc.
 * Floating Joystick on bottom-left; curved radial thumb arc on bottom-right
 * placing ATTACK, DASH, GRAPPLE (Q), SKILL (R), JUMP, and INTERACT (E) within natural thumb reach
 * with full env(safe-area-inset-*) padding.
 */
export const MobileControls: React.FC<MobileControlsProps> = ({
  visible,
  zone,
  nearPortal,
  bossHud,
  equippedWeaponId,
}) => {
  const padRef = useRef<HTMLDivElement>(null);
  const activePointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  if (!visible) return null;

  const isCombatZone =
    zone === 'dungeon' || zone === 'cavern' || zone === 'tower' || zone === 'arena' || zone === 'world_boss';

  const handleMove = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 16;

    let dx = clientX - cx;
    let dy = isCombatZone ? 0 : clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    setKnob({ x: dx, y: dy });
    EventBus.emit('mobile:joystick', { x: dx / maxR, y: dy / maxR });
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnob({ x: 0, y: 0 });
    EventBus.emit('mobile:joystick', { x: 0, y: 0 });
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-25 flex items-end justify-between box-border max-w-full"
      style={{
        paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom, 0.85rem))',
        paddingLeft: 'max(1rem, env(safe-area-inset-left, 1rem))',
        paddingRight: 'max(1rem, env(safe-area-inset-right, 1rem))',
      }}
    >
      {/* BOTTOM-LEFT: Floating Angkor Glass Joystick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          activePointerId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          handleMove(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current === e.pointerId) {
            handleMove(e.clientX, e.clientY);
          }
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto w-28 h-28 rounded-full bg-[#16110e]/70 border-2 border-[#d4af37]/65 backdrop-blur-md relative flex items-center justify-center touch-none shadow-[0_10px_28px_rgba(0,0,0,0.55)]"
      >
        <div className="pointer-events-none absolute inset-3 rounded-full border border-[#d4af37]/25" />
        <div
          className="w-11 h-11 rounded-full angkor-gold-cta shadow-lg"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* BOTTOM-RIGHT: Ergonomic Curved Thumb Arc */}
      <div className="pointer-events-auto relative w-[206px] h-[182px] shrink-0">
        {/* Contextual Exit / Focus / Fury Floating Pills above the arc */}
        <div className="absolute -top-9 right-0 flex items-center gap-1.5">
          {zone === 'dungeon' && bossHud?.difficulty === 'mythic' && bossHud.focusPct >= 100 && !bossHud.focusActive && (
            <button
              type="button"
              onPointerDown={() => EventBus.emit('input:focus')}
              className="px-3 py-1 rounded-full bg-cyan-400 border border-white text-slate-950 font-display font-bold text-[10px] shadow-lg animate-pulse active:scale-95"
            >
              ⚡ FOCUS
            </button>
          )}
          {zone === 'dungeon' && bossHud?.difficulty === 'mythic' && bossHud.furyPct >= 100 && !bossHud.furyActive && (
            <button
              type="button"
              onPointerDown={() => EventBus.emit('input:fury')}
              className="px-3 py-1 rounded-full bg-rose-600 border border-[#f7dc84] text-white font-display font-bold text-[10px] shadow-lg animate-pulse active:scale-95"
            >
              🔥 FURY
            </button>
          )}
          {nearPortal && (zone === 'dungeon' || zone === 'cavern' || zone === 'farm') && (
            <button
              type="button"
              onPointerDown={() =>
                EventBus.emit(zone === 'farm' ? 'input:exitFarm' : 'input:exitDungeon')
              }
              className="px-3 py-1 rounded-full bg-emerald-500 border border-[#f7dc84] text-slate-950 font-display font-bold text-[10px] shadow-lg animate-pulse active:scale-95"
            >
              EXIT VILLAGE
            </button>
          )}
        </div>

        {isCombatZone ? (
          <>
            {/* Anchor Primary: Large ATTACK button (bottom-right thumb sweet spot) */}
            <button
              type="button"
              onPointerDown={() => EventBus.emit('input:attack')}
              className="absolute right-0 bottom-0 w-[72px] h-[72px] rounded-full bg-gradient-to-b from-rose-500 via-red-600 to-rose-800 border-2 border-[#f7dc84] text-white font-display font-bold text-xs shadow-[0_8px_24px_rgba(220,38,38,0.55)] active:scale-95 transition"
            >
              {zone === 'cavern' ? '⛏️\nMINE' : '⚔️\nATK'}
            </button>

            {/* Arc Pos 1 (Upper-Right): JUMP */}
            <button
              type="button"
              onPointerDown={() => EventBus.emit('input:jump')}
              className="absolute right-1 bottom-[82px] w-14 h-14 rounded-full bg-gradient-to-b from-sky-400 to-sky-700 border border-[#f7dc84]/80 text-white font-display font-bold text-[10px] leading-tight whitespace-pre-line shadow-lg active:scale-95 transition"
            >
              {'▲\nJUMP'}
            </button>

            {/* Arc Pos 2 (Top-Mid): SKILL [R] */}
            <button
              type="button"
              onPointerDown={() => EventBus.emit('input:signatureSkill')}
              className="absolute right-[66px] bottom-[112px] w-14 h-14 rounded-full bg-gradient-to-b from-[#f7dc84] via-amber-500 to-amber-700 border-2 border-yellow-100 text-[#16110e] font-display font-black text-[10px] leading-tight whitespace-pre-line shadow-[0_0_18px_rgba(212,175,55,0.7)] active:scale-95 transition"
            >
              {'✨\nSKILL R'}
            </button>

            {/* Arc Pos 3 (Mid-Left): GRAPPLE [Q] */}
            <button
              type="button"
              onPointerDown={() => EventBus.emit('input:grapple')}
              className="absolute right-[122px] bottom-[70px] w-[52px] h-[52px] rounded-full bg-gradient-to-b from-emerald-500 to-emerald-800 border border-emerald-200/80 text-white font-display font-bold text-[10px] leading-tight whitespace-pre-line shadow-lg active:scale-95 transition"
            >
              {'🌿\nHOOK Q'}
            </button>

            {/* Arc Pos 4 (Bottom-Left of Arc): DASH */}
            <button
              type="button"
              onPointerDown={() => EventBus.emit('input:dash')}
              className="absolute right-[84px] bottom-1 w-14 h-14 rounded-full bg-gradient-to-b from-cyan-500 to-slate-800 border border-cyan-300/80 text-white font-display font-bold text-[10px] leading-tight whitespace-pre-line shadow-lg active:scale-95 transition"
            >
              {'💨\nDASH'}
            </button>

            {/* Optional Mythic Secondary (Parry / Coin) */}
            {zone === 'dungeon' &&
              (equippedWeaponId === 'weapon_preah_khan' ||
                equippedWeaponId === 'weapon_golden_riel_shot') && (
                <button
                  type="button"
                  onPointerDown={() => EventBus.emit('input:secondary')}
                  className="absolute right-[144px] bottom-2 w-12 h-12 rounded-full angkor-gold-cta font-display font-bold text-[9px] leading-tight whitespace-pre-line shadow-lg active:scale-95 transition"
                >
                  {equippedWeaponId === 'weapon_preah_khan' ? '🛡️\nPARRY' : '🪙\nCOIN'}
                </button>
              )}
          </>
        ) : (
          <>
            {/* Overworld / Farm Ergonomic Thumb Arc: INTERACT (E) anchor + MOUNT + EMOTE */}
            <button
              type="button"
              onPointerDown={() => EventBus.emit('input:interact')}
              className={`absolute right-0 bottom-0 w-[76px] h-[76px] rounded-full angkor-gold-cta font-display font-black text-[11px] leading-tight whitespace-pre-line shadow-xl active:scale-95 transition ${
                nearPortal ? 'ring-4 ring-[#f7dc84]/80 animate-pulse' : ''
              }`}
            >
              {zone === 'farm' ? '🌾\nFARM [E]' : nearPortal ? '🌀\nJOIN [E]' : '✦\nACT [E]'}
            </button>

            {zone === 'overworld' && (
              <button
                type="button"
                onPointerDown={() => EventBus.emit('input:toggleMount')}
                className="absolute right-[84px] bottom-2 w-14 h-14 rounded-full bg-gradient-to-b from-emerald-500 to-teal-800 border border-[#f7dc84]/70 text-white font-display font-bold text-[10px] leading-tight whitespace-pre-line shadow-lg active:scale-95 transition"
              >
                {'🐎\nMOUNT'}
              </button>
            )}

            <button
              type="button"
              onPointerDown={() => EventBus.emit('ui:openModal', { modal: 'emoteWheel' })}
              className="absolute right-2 bottom-[86px] w-14 h-14 rounded-full angkor-glass-btn font-display font-bold text-[10px] leading-tight whitespace-pre-line shadow-lg active:scale-95 transition"
            >
              {'🪷\nEMOTE'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
