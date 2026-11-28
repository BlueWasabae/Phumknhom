import React, { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '@shared/types';
import { ChevronDown, MessageCircle, Send } from 'lucide-react';
import { EventBus } from '../game/EventBus';
import { roomClient } from '../game/network/RoomClient';

interface ChatOverlayProps {
  open: boolean;
  playerName: string;
  kromTag?: string | null;
  isVip?: boolean;
  touchUiEnabled?: boolean;
  messages: ChatMessage[];
  draftPrefill?: { text: string; nonce: number } | null;
  onAddMessage: (msg: ChatMessage) => void;
}

/**
 * Update 3.8 — Smart Auto-Fading Angkor Glass Chat (Bottom-Left).
 * Automatically fades to 25% opacity after 8s of inactivity, brightens instantly on hover/focus/Enter,
 * and includes a 1-tap collapse toggle. Shifts cleanly above the Mobile Joystick when Touch UI is active.
 */
export const ChatOverlay: React.FC<ChatOverlayProps> = ({
  open,
  playerName,
  kromTag,
  isVip = false,
  touchUiEnabled = false,
  messages,
  draftPrefill,
  onAddMessage,
}) => {
  const [input, setInput] = useState('');
  const [channel, setChannel] = useState<'area' | 'krom'>('area');
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [idleFaded, setIdleFaded] = useState(false);
  const idleTimerRef = useRef<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (touchUiEnabled && typeof window !== 'undefined' && window.innerWidth < 640) {
      setCollapsed(true);
    }
  }, [touchUiEnabled]);

  const bumpActivity = () => {
    setIdleFaded(false);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      setIdleFaded(true);
    }, 8000);
  };

  useEffect(() => {
    bumpActivity();
    return () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, [messages.length, channel, open]);

  // Global Enter shortcut to brighten & focus chat when no modal is open
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      if (document.querySelector('dialog[open]')) return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      setCollapsed(false);
      bumpActivity();
      window.setTimeout(() => inputRef.current?.focus(), 20);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const visibleMessages =
    channel === 'krom'
      ? messages.filter((m) => m.channel === 'krom')
      : messages.filter((m) => m.channel !== 'krom');

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages.length, collapsed, channel]);

  useEffect(() => {
    if (open && draftPrefill) {
      setChannel('area');
      setCollapsed(false);
      setInput(draftPrefill.text);
      bumpActivity();
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open, draftPrefill]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    bumpActivity();
    const clean = input.trim().slice(0, 140);
    if (!clean) {
      inputRef.current?.blur();
      return;
    }

    if (channel === 'krom') {
      if (!kromTag) {
        onAddMessage({
          id: `krom-sys-${Date.now()}`,
          sender: 'Krom Hall',
          text: 'Join or create a Krom (MENU → Social) to chat with guildmates!',
          timestamp: Date.now(),
          channel: 'krom',
        });
        setInput('');
        return;
      }
      roomClient.sendKromChat(kromTag, clean.slice(0, 120));
      onAddMessage({
        id: `krom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: `[${kromTag}] ${playerName}`,
        text: clean.slice(0, 120),
        timestamp: Date.now(),
        channel: 'krom',
        kromTag,
        isVip,
      });
      EventBus.emit('player:chat', { text: `[${kromTag}] ${clean.slice(0, 108)}` });
      setInput('');
      return;
    }

    const whisperMatch = /^\/w\s+(\S+)\s+(.+)$/i.exec(clean);
    if (whisperMatch) {
      const targetName = whisperMatch[1];
      const body = whisperMatch[2].trim().slice(0, 120);
      if (!body) return;
      const sent = roomClient.sendWhisper(targetName, body);
      onAddMessage({
        id: `w-out-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: `Whisper → ${targetName}`,
        text: sent ? body : `${body} (offline)`,
        timestamp: Date.now(),
        channel: 'whisper',
      });
      setInput('');
      return;
    }

    const displaySender = kromTag ? `[${kromTag}] ${playerName}` : playerName;
    const msg: ChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: displaySender,
      text: clean.slice(0, 120),
      timestamp: Date.now(),
      channel: 'area',
      isVip,
    };
    onAddMessage(msg);
    EventBus.emit('player:chat', { text: clean.slice(0, 120) });
    setInput('');
  };

  const isDimmed = idleFaded && !hovered && !focused;
  const bottomPos = touchUiEnabled
    ? 'calc(max(0.85rem, env(safe-area-inset-bottom, 0.85rem)) + 124px)'
    : 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))';

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => {
          setCollapsed(false);
          bumpActivity();
        }}
        style={{
          bottom: bottomPos,
          left: 'max(0.75rem, env(safe-area-inset-left, 0.75rem))',
        }}
        className={`fixed z-30 angkor-glass-btn px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-display font-bold cursor-pointer transition-opacity duration-300 ${
          isDimmed ? 'opacity-40 hover:opacity-100' : 'opacity-100'
        }`}
      >
        <MessageCircle className="w-3.5 h-3.5 text-[#f7dc84]" />
        <span>Chat</span>
        {visibleMessages.length > 0 && (
          <span className="px-1.5 py-0.2 rounded-full bg-[#d4af37]/25 border border-[#d4af37]/45 text-[#f7dc84] font-mono text-[9px] angkor-tabular">
            {visibleMessages.length}
          </span>
        )}
      </button>
    );
  }

  return (
    <div
      onMouseEnter={() => {
        setHovered(true);
        bumpActivity();
      }}
      onMouseLeave={() => setHovered(false)}
      style={{
        bottom: bottomPos,
        left: 'max(0.75rem, env(safe-area-inset-left, 0.75rem))',
      }}
      className={`fixed z-40 w-[min(86vw,320px)] angkor-glass rounded-2xl overflow-hidden flex flex-col transition-opacity duration-500 ${
        isDimmed ? 'opacity-25' : 'opacity-100'
      }`}
    >
      <div className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#d4af37] to-transparent" />
      <div className="px-2.5 py-1.5 bg-[#16110e]/85 border-b border-[#d4af37]/25 flex items-center justify-between gap-2 text-[11px] font-display font-bold">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setChannel('area');
              bumpActivity();
            }}
            className={`px-2 py-0.5 rounded-lg text-[10px] border transition cursor-pointer active:scale-95 ${
              channel === 'area'
                ? 'bg-[#d4af37] text-[#16110e] border-[#f7dc84]'
                : 'bg-[#221914] text-amber-100/75 border-[#d4af37]/25 hover:text-[#f7dc84]'
            }`}
          >
            Area
          </button>
          <button
            type="button"
            onClick={() => {
              setChannel('krom');
              bumpActivity();
            }}
            className={`px-2 py-0.5 rounded-lg text-[10px] border transition cursor-pointer active:scale-95 ${
              channel === 'krom'
                ? 'bg-[#d4af37] text-[#16110e] border-[#f7dc84]'
                : 'bg-[#221914] text-amber-100/75 border-[#d4af37]/25 hover:text-[#f7dc84]'
            }`}
          >
            🛡️ Krom {kromTag ? `[${kromTag}]` : ''}
          </button>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="px-1.5 py-0.5 rounded-lg bg-[#221914] hover:bg-[#33261d] text-[#f7dc84] cursor-pointer flex items-center gap-0.5 text-[10px] active:scale-95 transition"
          aria-label="Collapse chat"
          title="Collapse Chat (1-Tap)"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="max-h-28 overflow-y-auto px-2.5 py-1.5 space-y-1 text-xs bg-[#120d0a]/60">
        {visibleMessages.length === 0 ? (
          <div className="text-[11px] text-amber-100/50 italic">
            {channel === 'krom'
              ? kromTag
                ? `Krom [${kromTag}] channel ready!`
                : 'Join a Krom in MENU → Social for Krom Chat.'
              : 'Press [Enter] to chat with villagers...'}
          </div>
        ) : (
          visibleMessages.map((m) => {
            const isWhisper = m.sender.startsWith('Whisper ') || m.channel === 'whisper';
            const isKrom = m.channel === 'krom';
            return (
              <div
                key={m.id}
                className={`leading-snug ${isWhisper ? 'text-fuchsia-300 italic' : ''}`}
              >
                {m.isVip && (
                  <span className="inline-block mr-1 px-1 py-0.2 rounded bg-gradient-to-r from-[#d4af37] to-[#f7dc84] text-[#16110e] font-display font-bold text-[9px] align-middle">
                    👑
                  </span>
                )}
                <span
                  className={`font-bold mr-1 ${
                    isKrom ? 'text-[#f7dc84]' : isWhisper ? 'text-fuchsia-300' : 'text-emerald-300'
                  }`}
                >
                  {m.sender}:
                </span>
                <span className={isWhisper ? 'text-fuchsia-100' : 'text-amber-50/95'}>{m.text}</span>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-1.5 bg-[#16110e]/90 border-t border-[#d4af37]/25 flex gap-1.5"
      >
        <input
          ref={inputRef}
          type="text"
          maxLength={140}
          value={input}
          onFocus={() => {
            setFocused(true);
            bumpActivity();
          }}
          onBlur={() => {
            setFocused(false);
            bumpActivity();
          }}
          onChange={(e) => {
            setInput(e.target.value);
            bumpActivity();
          }}
          placeholder={
            channel === 'krom'
              ? kromTag
                ? `Message [${kromTag}]...`
                : 'Join a Krom to chat...'
              : 'Press Enter to chat or /w <name>...'
          }
          className="flex-1 px-2.5 py-1 rounded-lg bg-[#0d0907]/90 border border-[#d4af37]/30 text-xs text-amber-50 placeholder:text-amber-100/35 focus:outline-none focus:border-[#f7dc84]"
        />
        <button
          type="submit"
          aria-label="Send chat message"
          className="angkor-gold-cta px-2.5 py-1 rounded-lg cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
