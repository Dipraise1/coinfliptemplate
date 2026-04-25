'use client';

import { useState, useEffect, useCallback, useRef, CSSProperties } from 'react';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import {
  HelpCircle, Shield, Volume2, VolumeX,
  Wallet, X, Copy, LogOut, ChevronDown, Check,
} from 'lucide-react';

// ─── Design tokens ────────────────────────────────────────────────────────────
const WOOD_URL  = 'https://picsum.photos/id/1015/400/200';
const SOL_LOGO  = 'https://cryptologos.cc/logos/solana-sol-logo.png';
// 3-D space photo — Milky Way by Greg Rakozy (Unsplash free licence)
const GALAXY_BG = 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1920&q=80';
// Moon surface photo (Wikimedia Commons, public domain) — tinted purple for alien planet
const MOON_IMG  = 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/FullMoon2010.jpg/600px-FullMoon2010.jpg';

const PURPLE = '#9945FF';
const TEAL   = '#00FFA3';

const SOL_TABS        = ['0.5 SOL', '1 SOL', '5 SOL'];
const CONFETTI_COLORS = [PURPLE, TEAL, '#FFD700', '#FF6B6B', '#4ECDC4', '#FF9F43', '#fff'];

// ─── Wallet config ────────────────────────────────────────────────────────────
type WalletId = 'phantom' | 'solflare' | 'backpack';

const WALLETS: { id: WalletId; name: string; icon: string; color: string; installUrl: string }[] = [
  { id: 'phantom',  name: 'Phantom',  icon: '👻', color: '#AB9FF2', installUrl: 'https://phantom.app' },
  { id: 'solflare', name: 'Solflare', icon: '☀️', color: '#FC7B02', installUrl: 'https://solflare.com' },
  { id: 'backpack', name: 'Backpack', icon: '🎒', color: '#E33E3F', installUrl: 'https://backpack.app' },
];

function getProvider(id: WalletId) {
  const w = window as any;
  if (id === 'phantom')  return w.phantom?.solana ?? (w.solana?.isPhantom ? w.solana : null);
  if (id === 'solflare') return w.solflare ?? null;
  if (id === 'backpack') return w.backpack ?? null;
  return null;
}

async function fetchSolBalance(address: string): Promise<number> {
  try {
    const res = await fetch('https://api.mainnet-beta.solana.com', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getBalance', params: [address] }),
    });
    const data = await res.json();
    return +(((data.result?.value ?? 0) / 1e9).toFixed(4));
  } catch {
    return +(Math.random() * 45 + 5).toFixed(4); // fallback demo balance
  }
}

// ─── Wood button style factory ────────────────────────────────────────────────
function woodStyle(base: string, opts: { glow?: string; border?: string } = {}): CSSProperties {
  return {
    backgroundImage:    `url(${WOOD_URL})`,
    backgroundSize:     '120px 60px',
    backgroundBlendMode: 'overlay',
    backgroundColor:    base,
    border:             `1px solid ${opts.border ?? 'rgba(139,80,30,0.65)'}`,
    boxShadow: [
      'inset 0 1px 0 rgba(255,225,120,0.22)',
      'inset 0 -2px 0 rgba(0,0,0,0.55)',
      'inset 2px 0 0 rgba(255,200,80,0.07)',
      'inset -2px 0 0 rgba(0,0,0,0.28)',
      '0 3px 8px rgba(0,0,0,0.55)',
      opts.glow ?? '',
    ].filter(Boolean).join(', '),
    textShadow: '0 1px 3px rgba(0,0,0,0.85)',
    cursor: 'pointer',
  };
}

// ─── Stars ────────────────────────────────────────────────────────────────────
const STARS = Array.from({ length: 72 }, (_, i) => ({
  id: i, x: (i * 9.37 + 3.1) % 100, y: (i * 7.13 + 6.9) % 100,
  size: ((i % 3) * 0.7) + 0.9, opacity: ((i % 5) * 0.12) + 0.22,
  duration: ((i % 4) * 1.5) + 2.2, delay: (i % 11) * 0.18,
}));

function Stars() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {STARS.map((s) => (
        <motion.div key={s.id} className="absolute rounded-full bg-white"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size, opacity: s.opacity }}
          animate={{ opacity: [s.opacity, s.opacity * 0.15, s.opacity] }}
          transition={{ duration: s.duration, repeat: Infinity, ease: 'easeInOut', delay: s.delay }}
        />
      ))}
    </div>
  );
}

// ─── Floating sparks ──────────────────────────────────────────────────────────
const SPARKS = Array.from({ length: 10 }, (_, i) => ({
  id: i, y: 8 + (i * 8.5) % 70, duration: 9 + (i % 5) * 2.5,
  delay: i * 1.8, size: 10 + (i % 3) * 5, glyph: ['✦','✧','·','⋆','∗'][i % 5],
}));

function Sparks() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {SPARKS.map((s) => (
        <motion.span key={s.id} className="absolute text-white/20 select-none"
          style={{ top: `${s.y}%`, fontSize: s.size }}
          initial={{ x: '-8%' }} animate={{ x: '108%' }}
          transition={{ duration: s.duration, delay: s.delay, repeat: Infinity, ease: 'linear' }}
        >{s.glyph}</motion.span>
      ))}
    </div>
  );
}

// ─── Confetti ─────────────────────────────────────────────────────────────────
const CONFETTI = Array.from({ length: 55 }, (_, i) => ({
  id: i, x: (i * 7.3 + 1.7) % 100,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  size: (i % 3) * 5 + 6, duration: (i % 3) * 0.9 + 1.8,
  delay: (i % 9) * 0.07, drift: ((i % 7) - 3) * 18, round: i % 2 === 0,
}));

function Confetti({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="fixed inset-0 pointer-events-none z-[200] overflow-hidden">
      {CONFETTI.map((p) => (
        <motion.div key={p.id} className="absolute"
          style={{ left: `${p.x}%`, top: -24, width: p.size, height: p.size,
            borderRadius: p.round ? '50%' : '3px', backgroundColor: p.color }}
          animate={{ y: ['0vh','110vh'], x: [0, p.drift], rotate: [0, p.round ? 360 : -360], opacity: [1, 0.85, 0] }}
          transition={{ duration: p.duration + 1.6, delay: p.delay, ease: 'easeIn' }}
        />
      ))}
    </div>
  );
}

// ─── 3-D floating mini coins (outside the frame) ──────────────────────────────
const MINI_COINS = [
  { x: '4%',  y: '22%', size: 52, opacity: 0.38, delay: 0,   drift: -8 },
  { x: '91%', y: '18%', size: 40, opacity: 0.28, delay: 1.1, drift:  8 },
  { x: '2%',  y: '68%', size: 35, opacity: 0.22, delay: 0.6, drift: -6 },
  { x: '93%', y: '72%', size: 58, opacity: 0.32, delay: 1.8, drift:  10 },
  { x: '48%', y: '96%', size: 30, opacity: 0.2,  delay: 0.3, drift:  4 },
];

function FloatingCoins() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-[5]">
      {MINI_COINS.map((c, i) => (
        <motion.div key={i}
          className="absolute rounded-full flex items-center justify-center"
          style={{
            left: c.x, top: c.y, width: c.size, height: c.size, opacity: c.opacity,
            background: 'radial-gradient(circle at 36% 28%, #FFF5B8, #FFD700, #FFA500, #C07800)',
            border: '2px solid rgba(255,245,110,0.7)',
            boxShadow: '0 0 14px rgba(255,215,0,0.6), 0 0 28px rgba(255,165,0,0.3)',
          }}
          animate={{ y: [0, -14, 0], rotate: [0, 8, 0, -8, 0], x: [0, c.drift, 0] }}
          transition={{ duration: 4.5 + i * 0.7, repeat: Infinity, ease: 'easeInOut', delay: c.delay }}
        >
          <img src={SOL_LOGO} alt="" className="object-contain"
            style={{ width: c.size * 0.52, height: c.size * 0.52,
              filter: 'brightness(0) invert(1) drop-shadow(0 1px 4px rgba(255,255,255,0.9))' }}
          />
        </motion.div>
      ))}
    </div>
  );
}

// ─── 3-D crystal gems ─────────────────────────────────────────────────────────
const GEMS = [
  { x: '1%',  y: '38%', color: PURPLE, size: 22, delay: 0 },
  { x: '96%', y: '32%', color: TEAL,   size: 16, delay: 0.8 },
  { x: '0%',  y: '58%', color: '#FFD700', size: 14, delay: 1.4 },
  { x: '95%', y: '60%', color: PURPLE, size: 18, delay: 2.0 },
  { x: '50%', y: '3%',  color: TEAL,   size: 12, delay: 0.4 },
];

function CrystalGems() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-[5]">
      {GEMS.map((g, i) => (
        <motion.div key={i}
          style={{
            position: 'absolute', left: g.x, top: g.y,
            width: g.size, height: g.size * 1.45,
            clipPath: 'polygon(50% 0%,100% 35%,85% 100%,15% 100%,0% 35%)',
            background: `linear-gradient(160deg,${g.color}ee 0%,${g.color}55 50%,${g.color}22 100%)`,
            boxShadow: `0 0 12px ${g.color}99, 0 0 24px ${g.color}44`,
            filter: 'drop-shadow(0 0 6px ' + g.color + '88)',
          }}
          animate={{ y: [0, -13, 0], rotate: [0, 6, 0, -6, 0], opacity: [0.55, 0.9, 0.55] }}
          transition={{ duration: 3.2 + i * 0.5, repeat: Infinity, ease: 'easeInOut', delay: g.delay }}
        />
      ))}
    </div>
  );
}

// ─── Planet (moon photo tinted purple) ───────────────────────────────────────
function Planet() {
  return (
    <div className="absolute pointer-events-none" style={{ left: '-170px', top: '50%', transform: 'translateY(-50%)' }}>
      {/* Atmosphere halo */}
      <div style={{
        position: 'absolute', inset: '-30px', borderRadius: '50%',
        background: `radial-gradient(circle,transparent 48%,${PURPLE}55 62%,${PURPLE}22 72%,transparent 80%)`,
        filter: 'blur(8px)',
      }} />
      {/* Planet disc using real moon photo + purple tint */}
      <div style={{
        width: 240, height: 240, borderRadius: '50%', overflow: 'hidden', position: 'relative',
        boxShadow: `inset -40px -30px 60px rgba(0,0,0,0.85), 0 0 60px ${PURPLE}44, 0 0 120px ${PURPLE}22`,
      }}>
        <img
          src={MOON_IMG}
          alt=""
          style={{
            width: '100%', height: '100%', objectFit: 'cover',
            filter: 'hue-rotate(270deg) saturate(1.8) brightness(0.48)',
          }}
        />
        {/* Terminator shadow (night side) */}
        <div style={{
          position: 'absolute', inset: 0, borderRadius: '50%',
          background: 'linear-gradient(110deg,transparent 38%,rgba(0,0,0,0.75) 65%)',
        }} />
      </div>
      {/* Small orbiting moon */}
      <motion.div
        style={{
          position: 'absolute', top: 10, right: -18,
          width: 32, height: 32, borderRadius: '50%', overflow: 'hidden',
          boxShadow: `inset -6px -4px 12px rgba(0,0,0,0.7), 0 0 10px ${PURPLE}55`,
        }}
        animate={{ y: [-6, 6, -6] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <img
          src={MOON_IMG}
          alt=""
          style={{
            width: '100%', height: '100%', objectFit: 'cover',
            filter: 'hue-rotate(200deg) saturate(1.4) brightness(0.4)',
          }}
        />
      </motion.div>
    </div>
  );
}

// ─── Platform glow ring ───────────────────────────────────────────────────────
function PlatformRing() {
  return (
    <motion.div className="absolute -top-3 left-1/2 -translate-x-1/2 w-60 h-5 rounded-full"
      animate={{
        boxShadow: [
          `0 0 8px 2px ${PURPLE}66,0 0 18px ${TEAL}22`,
          `0 0 12px 3px ${TEAL}55,0 0 22px ${PURPLE}22`,
          `0 0 8px 2px ${PURPLE}66,0 0 18px ${TEAL}22`,
        ], opacity: [0.65, 0.85, 0.65],
      }}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      style={{ background: `linear-gradient(180deg,${PURPLE}33 0%,transparent 100%)`, border: `1px solid ${PURPLE}44` }}
    />
  );
}

// ─── Stat box ─────────────────────────────────────────────────────────────────
function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl p-3"
      style={{ background: 'rgba(0,0,0,0.5)', border: 'rgba(153,69,255,0.18) 1px solid', boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.5)' }}>
      <div className="text-white/35 text-[9px] font-bold uppercase tracking-widest mb-1.5 font-game">{label}</div>
      <div className="flex items-center gap-1">
        <span style={{ color: TEAL, fontSize: 11 }}>◎</span>
        <span className="text-white font-black text-sm font-game">{value}</span>
      </div>
    </div>
  );
}

// ─── Wallet Modal ─────────────────────────────────────────────────────────────
function WalletModal({
  onClose,
  onConnect,
  connecting,
}: {
  onClose: () => void;
  onConnect: (id: WalletId) => void;
  connecting: boolean;
}) {
  const detected = (id: WalletId) => {
    if (typeof window === 'undefined') return false;
    return !!getProvider(id);
  };

  return (
    <motion.div className="fixed inset-0 z-[400] flex items-center justify-center"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} />

      {/* Modal panel */}
      <motion.div
        initial={{ scale: 0.72, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.72, y: 30, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        className="relative z-10 w-[380px] rounded-2xl overflow-hidden"
        style={{
          backgroundImage: `url(${WOOD_URL}), linear-gradient(155deg,#1a0540,#0d0118)`,
          backgroundSize: '200px 100px, 100% 100%',
          backgroundBlendMode: 'overlay, normal',
          border: `1px solid ${PURPLE}66`,
          boxShadow: `0 0 0 1px rgba(80,35,10,0.6),0 0 0 3px rgba(200,164,101,0.3),0 30px 80px rgba(0,0,0,0.9),0 0 80px ${PURPLE}33`,
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="flex items-center gap-2.5">
            <Wallet size={18} style={{ color: TEAL }} />
            <span className="font-black text-lg text-white tracking-wide font-game">Connect Wallet</span>
          </div>
          <motion.button onClick={onClose} whileHover={{ scale: 1.2 }} whileTap={{ scale: 0.85 }}
            className="w-8 h-8 rounded-full flex items-center justify-center text-white/40 hover:text-white/80"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <X size={15} />
          </motion.button>
        </div>

        {/* Wallet options */}
        <div className="p-5 flex flex-col gap-3">
          {WALLETS.map((w) => {
            const isDetected = detected(w.id);
            return (
              <motion.button key={w.id}
                onClick={() => onConnect(w.id)}
                disabled={connecting}
                whileHover={!connecting ? { scale: 1.02, filter: 'brightness(1.18)' } : {}}
                whileTap={!connecting ? { scale: 0.98 } : {}}
                className="w-full p-4 rounded-xl flex items-center gap-4 text-left"
                style={{
                  ...woodStyle('#4A2010', { border: `1px solid ${w.color}44`, glow: isDetected ? `0 0 12px ${w.color}33` : '' }),
                  backgroundSize: '100px 50px',
                  opacity: connecting ? 0.7 : 1,
                }}
              >
                <span className="text-3xl leading-none">{w.icon}</span>
                <div className="flex-1">
                  <div className="font-black text-white font-game">{w.name}</div>
                  <div className="text-[11px] mt-0.5" style={{ color: isDetected ? TEAL : 'rgba(255,255,255,0.35)' }}>
                    {isDetected ? '✓ Detected' : 'Not installed — click to install'}
                  </div>
                </div>
                <div className="w-2 h-2 rounded-full"
                  style={{ background: isDetected ? TEAL : 'rgba(255,255,255,0.15)', boxShadow: isDetected ? `0 0 8px ${TEAL}` : 'none' }}
                />
              </motion.button>
            );
          })}
        </div>

        {/* Footer note */}
        <div className="px-6 pb-5 text-center">
          <span className="text-white/25 text-[10px]">
            By connecting you agree to the terms of service.
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Connected wallet dropdown ────────────────────────────────────────────────
function ConnectedBadge({
  address, balance, walletIcon, onDisconnect,
}: { address: string; balance: number | null; walletIcon: string; onDisconnect: () => void }) {
  const [open, setOpen]     = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const shortAddr = `${address.slice(0, 4)}…${address.slice(-4)}`;

  const copyAddr = () => {
    navigator.clipboard.writeText(address).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div ref={ref} className="relative">
      <motion.button
        onClick={() => setOpen((o) => !o)}
        whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full font-bold text-[11px] text-white"
        style={{
          ...woodStyle('#3A1860', { border: `1px solid ${PURPLE}99`, glow: `0 0 14px ${PURPLE}55` }),
          backgroundSize: '80px 40px',
        }}
      >
        <span className="text-base leading-none">{walletIcon}</span>
        <div className="h-2 w-2 rounded-full bg-[#00C853]" style={{ boxShadow: '0 0 6px #00C853' }} />
        <span style={{ color: TEAL }}>{balance !== null ? `${balance} SOL` : shortAddr}</span>
        <ChevronDown size={11} style={{ opacity: 0.6, transform: open ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.92 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full right-0 mt-2 w-52 rounded-xl overflow-hidden z-50"
            style={{
              backgroundImage: `url(${WOOD_URL}), linear-gradient(155deg,#1a0540,#0d0118)`,
              backgroundSize: '100px 50px, 100% 100%',
              backgroundBlendMode: 'overlay, normal',
              border: `1px solid ${PURPLE}55`,
              boxShadow: `0 20px 50px rgba(0,0,0,0.8),0 0 30px ${PURPLE}22`,
            }}
          >
            <div className="px-4 py-3 border-b border-white/[0.06]">
              <div className="text-white/40 text-[9px] uppercase tracking-widest mb-0.5 font-game">Address</div>
              <div className="text-white/70 text-xs font-mono">{shortAddr}</div>
            </div>
            {[
              { Icon: Copy,   label: copied ? 'Copied!' : 'Copy address', fn: copyAddr },
              { Icon: LogOut, label: 'Disconnect',                          fn: onDisconnect },
            ].map(({ Icon, label, fn }) => (
              <button key={label} onClick={fn}
                className="w-full flex items-center gap-3 px-4 py-3 text-left text-white/60 hover:text-white hover:bg-white/[0.05] transition-colors"
              >
                <Icon size={13} />
                <span className="text-xs font-bold font-game">{label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function CoinFlipGame() {
  // ── Game state ──────────────────────────────────────────────────────────────
  const [wagerAmount,  setWagerAmount]  = useState<number>(0.9);
  const [multipleBets, setMultipleBets] = useState<number>(23);
  const [advancedOpen, setAdvancedOpen] = useState<boolean>(true);
  const [isFlipping,   setIsFlipping]   = useState<boolean>(false);
  const [result,       setResult]       = useState<'win' | 'loss' | null>(null);
  const [showBanner,   setShowBanner]   = useState<boolean>(false);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);
  const [muted,        setMuted]        = useState<boolean>(false);
  const [activeTab,    setActiveTab]    = useState<number>(1);
  const [wagerInput,   setWagerInput]   = useState<string>('0.9');

  // ── Wallet state ────────────────────────────────────────────────────────────
  const [showWalletModal,  setShowWalletModal]  = useState<boolean>(false);
  const [walletAddress,    setWalletAddress]    = useState<string | null>(null);
  const [walletBalance,    setWalletBalance]    = useState<number | null>(null);
  const [walletConnecting, setWalletConnecting] = useState<boolean>(false);
  const [connectedWallet,  setConnectedWallet]  = useState<WalletId | null>(null);

  const coinControls = useAnimation();

  // ── Derived values ──────────────────────────────────────────────────────────
  const maxPayout    = +(wagerAmount * multipleBets * 1.02).toFixed(4);
  const totalWager   = +(wagerAmount * multipleBets).toFixed(4);
  const potentialWin = +(wagerAmount * 1.02).toFixed(4);

  // ── Idle coin animation ─────────────────────────────────────────────────────
  const startIdleAnim = useCallback(() => {
    coinControls.start({
      y:       [0, -16, 0],
      rotateZ: [0, 1.8, 0, -1.8, 0],
      transition: {
        y:       { duration: 3.6, repeat: Infinity, ease: 'easeInOut' },
        rotateZ: { duration: 5.2, repeat: Infinity, ease: 'easeInOut' },
      },
    });
  }, [coinControls]);

  useEffect(() => { startIdleAnim(); }, [startIdleAnim]);

  // ── Wallet functions ────────────────────────────────────────────────────────
  const connectWallet = async (id: WalletId) => {
    setWalletConnecting(true);
    try {
      const provider = getProvider(id);
      if (!provider) {
        window.open(WALLETS.find((w) => w.id === id)!.installUrl, '_blank');
        return;
      }
      const resp = await provider.connect();
      const addr: string = resp.publicKey.toString();
      setWalletAddress(addr);
      setConnectedWallet(id);
      setShowWalletModal(false);
      const bal = await fetchSolBalance(addr);
      setWalletBalance(bal);
    } catch (err) {
      console.error('Wallet connect failed:', err);
    } finally {
      setWalletConnecting(false);
    }
  };

  const disconnectWallet = async () => {
    if (connectedWallet) {
      try { await getProvider(connectedWallet)?.disconnect(); } catch {}
    }
    setWalletAddress(null);
    setWalletBalance(null);
    setConnectedWallet(null);
  };

  // ── Wager helpers ───────────────────────────────────────────────────────────
  const clamp = (v: number) => Math.round(Math.max(0.01, Math.min(v, 100)) * 10000) / 10000;

  const applyWager = (v: number) => {
    const c = clamp(v);
    setWagerAmount(c);
    setWagerInput(String(c));
  };

  // ── Flip handler ────────────────────────────────────────────────────────────
  const handleFlip = async () => {
    if (isFlipping) return;
    setIsFlipping(true);
    setResult(null);
    setShowBanner(false);
    setShowConfetti(false);

    coinControls.stop();
    coinControls.set({ y: 0, rotateZ: 0, rotateY: 0, scale: 1 });

    await coinControls.start({
      rotateY: [0, 360, 720, 1080],
      y:       [0, -34, -24, 0],
      scale:   [1, 1.2, 1.12, 1],
      transition: { duration: 2, ease: [0.25, 0.46, 0.45, 0.94] },
    });

    coinControls.set({ rotateY: 0, scale: 1 });

    const won = Math.random() < 0.6;
    setResult(won ? 'win' : 'loss');
    setShowBanner(true);
    if (won) setShowConfetti(true);
    setIsFlipping(false);
    startIdleAnim();

    setTimeout(() => { setShowBanner(false); setShowConfetti(false); }, 3800);
  };

  const walletIcon = connectedWallet ? WALLETS.find((w) => w.id === connectedWallet)!.icon : '👻';

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative min-h-screen overflow-hidden flex items-center justify-center font-game"
      style={{ background: '#08010f' }}>

      {/* ── COSMIC BACKGROUND ──────────────────────────────────────────────── */}
      <div className="absolute inset-0">
        {/* Real galaxy photo (Greg Rakozy / Unsplash) */}
        <img
          src={GALAXY_BG}
          alt=""
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
          style={{ opacity: 0.14, mixBlendMode: 'lighten' }}
        />

        {/* CSS nebula overlays */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#1b0438] via-[#0d0118] to-[#040010]" />
        <div className="absolute top-0 right-0 w-4/5 h-4/5
          bg-[radial-gradient(ellipse_at_75%_15%,rgba(110,55,200,0.25)_0%,transparent_65%)]" />
        <div className="absolute bottom-0 left-0 w-3/5 h-3/5
          bg-[radial-gradient(ellipse_at_15%_90%,rgba(0,255,163,0.05)_0%,transparent_65%)]" />

        {/* 3-D planet — moon photo with purple tint */}
        <Planet />

        <Stars />
        <Sparks />
      </div>

      {/* 3-D floating coins + crystals (between bg and frame) */}
      <FloatingCoins />
      <CrystalGems />

      <Confetti active={showConfetti} />

      {/* ── RESULT BANNER ────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {showBanner && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5, rotate: -6 }}
            animate={result === 'win'
              ? { opacity: 1, scale: [0.5, 1.15, 0.95, 1.05, 1], rotate: 0 }
              : { opacity: 1, scale: [0.5, 1.1, 1], rotate: [6, -4, 2, -1, 0] }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ type: 'spring', stiffness: 360, damping: 22, duration: 0.55 }}
            className="fixed inset-0 flex items-center justify-center z-[150] select-none pointer-events-none"
            style={{ filter: result === 'win' ? `drop-shadow(0 0 24px ${TEAL}88)` : 'drop-shadow(0 0 24px rgba(255,60,60,0.7))' }}
          >
            {/* outer carved wood frame */}
            <div style={{
              background: 'linear-gradient(148deg,#E8C97A,#A0622A,#5C3317,#8B4513,#C8A465)',
              padding: '4px',
              borderRadius: 16,
              boxShadow: '0 0 0 2px rgba(80,35,10,0.9), 0 12px 40px rgba(0,0,0,0.8)',
            }}>
              <div style={{
                backgroundImage: `url(${WOOD_URL}), linear-gradient(155deg,${result === 'win' ? '#0d3320,#0a2218' : '#330d0d,#22080a'})`,
                backgroundSize: '200px 100px, 100% 100%',
                backgroundBlendMode: 'overlay, normal',
                borderRadius: 13,
                padding: '4px',
                boxShadow: 'inset 0 2px 6px rgba(255,220,140,0.18), inset 0 -2px 6px rgba(0,0,0,0.6)',
              }}>
                <div style={{
                  background: result === 'win' ? 'rgba(0,15,8,0.92)' : 'rgba(15,0,4,0.92)',
                  borderRadius: 10,
                  padding: '16px 36px',
                  border: `1px solid ${result === 'win' ? TEAL + '55' : '#FF444455'}`,
                }}>
                  {/* top label strip */}
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <div style={{ flex: 1, height: 1, background: result === 'win' ? `linear-gradient(90deg,transparent,${TEAL}88)` : 'linear-gradient(90deg,transparent,#FF444488)' }} />
                    <span className="font-game font-black text-[10px] tracking-[0.35em] uppercase"
                      style={{ color: result === 'win' ? TEAL : '#FF6666', opacity: 0.8 }}>
                      {result === 'win' ? '✦ WINNER ✦' : '✦ BUSTED ✦'}
                    </span>
                    <div style={{ flex: 1, height: 1, background: result === 'win' ? `linear-gradient(90deg,${TEAL}88,transparent)` : 'linear-gradient(90deg,#FF444488,transparent)' }} />
                  </div>

                  {/* main amount */}
                  <div className="flex items-center justify-center gap-3 font-game font-black whitespace-nowrap"
                    style={{ fontSize: 28, color: result === 'win' ? TEAL : '#FF6666',
                             textShadow: result === 'win' ? `0 0 20px ${TEAL}` : '0 0 20px #FF4444' }}>
                    <span style={{ fontSize: 32 }}>{result === 'win' ? '🏆' : '💀'}</span>
                    {result === 'win' ? `+${potentialWin} SOL` : `−${wagerAmount} SOL`}
                    <span style={{ fontSize: 32 }}>{result === 'win' ? '🏆' : '💀'}</span>
                  </div>

                  {/* bottom carved text */}
                  <div className="flex items-center justify-center mt-2">
                    <span className="font-game font-bold text-[9px] tracking-[0.3em] uppercase"
                      style={{ color: '#D2B48C', opacity: 0.55 }}>
                      {result === 'win' ? 'collect your winnings' : 'better luck next flip'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── WALLET MODAL ─────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {showWalletModal && (
          <WalletModal
            onClose={() => setShowWalletModal(false)}
            onConnect={connectWallet}
            connecting={walletConnecting}
          />
        )}
      </AnimatePresence>

      {/* ── ARCADE FRAME ─────────────────────────────────────────────────────── */}
      <div className="relative z-10 w-full max-w-[940px] mx-auto px-2 md:px-4 py-4 md:py-8">

        {/* Outermost gold-wood gradient border */}
        <div className="rounded-[20px] p-[4px]"
          style={{
            background: 'linear-gradient(148deg,#E8C97A,#A0622A,#5C3317,#8B4513,#C8A465,#5C3317,#8B4513)',
            boxShadow: [
              '0 0 0 1px rgba(80,35,10,0.9)',
              '0 0 0 4px rgba(200,164,101,0.45)',
              '0 28px 90px rgba(0,0,0,0.92)',
              '0 0 90px rgba(153,69,255,0.14)',
            ].join(', '),
          }}
        >
          {/* Inner wood ring */}
          <div className="rounded-[17px] p-[3px]"
            style={{
              backgroundImage: `url(${WOOD_URL})`, backgroundSize: '180px 90px',
              backgroundBlendMode: 'overlay', backgroundColor: '#6B3510',
              boxShadow: 'inset 0 2px 8px rgba(255,220,140,0.18),inset 0 -3px 8px rgba(0,0,0,0.65)',
            }}
          >
            {/* Dark game panel */}
            <div className="rounded-2xl overflow-hidden" style={{ background: '#0f0820' }}>

              {/* ── TOP BAR ───────────────────────────────────────────────── */}
              <div className="flex items-center justify-between px-6 py-4 gap-4"
                style={{
                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                  background:   'linear-gradient(180deg,rgba(153,69,255,0.07) 0%,transparent 100%)',
                }}
              >
                {/* Logo */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-base font-black text-black"
                    style={{ background: 'radial-gradient(circle at 35% 30%,#FFF0A0,#FFD700,#FFA500)',
                             boxShadow: '0 2px 6px rgba(0,0,0,0.5)' }}>
                    ◎
                  </div>
                  <div className="flex flex-col leading-none gap-0.5">
                    <span className="text-[20px] md:text-[22px] font-black tracking-[0.18em] uppercase"
                      style={{
                        background: 'linear-gradient(135deg,#CF9FFF 0%,#9945FF 40%,#00FFA3 100%)',
                        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                        filter: 'drop-shadow(0 0 10px rgba(153,69,255,0.55))',
                      }}>
                      COIN FLIP
                    </span>
                    <span className="text-[9px] font-bold tracking-[0.2em] uppercase"
                      style={{ color: '#D2B48C', opacity: 0.75, letterSpacing: '0.18em' }}>
                      for sigmund007
                    </span>
                    {/* real Solana brand image strip */}
                    <div className="flex items-center gap-1 mt-1">
                      <img
                        src="https://s2.coinmarketcap.com/static/img/coins/64x64/5426.png"
                        alt="SOL"
                        style={{ width: 14, height: 14, borderRadius: '50%', opacity: 0.85 }}
                      />
                      <span style={{ color: '#9945FF', fontSize: 8, fontWeight: 900, letterSpacing: '0.2em', opacity: 0.9 }}>
                        SOLANA
                      </span>
                      <img
                        src="https://s2.coinmarketcap.com/static/img/coins/64x64/5426.png"
                        alt="SOL"
                        style={{ width: 14, height: 14, borderRadius: '50%', opacity: 0.85 }}
                      />
                    </div>
                  </div>
                </div>

                {/* SOL tabs + wallet button */}
                <div className="flex items-center gap-2 flex-wrap justify-end">
                  {SOL_TABS.map((tab, i) => (
                    <motion.button key={i} onClick={() => setActiveTab(i)}
                      whileHover={{ scale: 1.09 }} whileTap={{ scale: 0.91 }}
                      className="hidden sm:flex px-3 py-1.5 rounded-full text-[11px] font-bold text-white items-center gap-1.5"
                      style={{
                        ...woodStyle(activeTab === i ? PURPLE : '#3C1E08', {
                          glow:   activeTab === i ? `0 0 16px ${PURPLE}88,0 4px 10px rgba(0,0,0,0.5)` : '',
                          border: activeTab === i ? `1px solid ${PURPLE}cc` : '1px solid rgba(139,80,30,0.5)',
                        }),
                        backgroundSize: '80px 40px',
                      }}
                    >
                      <span style={{ color: TEAL }}>◎</span>{tab}
                    </motion.button>
                  ))}

                  {/* Divider */}
                  <div className="hidden sm:block w-px h-6 bg-white/10 mx-1" />

                  {/* Connect wallet / connected badge */}
                  {walletAddress ? (
                    <ConnectedBadge
                      address={walletAddress}
                      balance={walletBalance}
                      walletIcon={walletIcon}
                      onDisconnect={disconnectWallet}
                    />
                  ) : (
                    <motion.button
                      onClick={() => setShowWalletModal(true)}
                      disabled={walletConnecting}
                      whileHover={!walletConnecting ? { scale: 1.06 } : {}}
                      whileTap={!walletConnecting ? { scale: 0.94 } : {}}
                      className="flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-black text-white"
                      style={{
                        ...woodStyle('#3A1860', {
                          border: `1px solid ${PURPLE}99`,
                          glow: `0 0 14px ${PURPLE}55`,
                        }),
                        backgroundSize: '80px 40px',
                        opacity: walletConnecting ? 0.7 : 1,
                      }}
                    >
                      <Wallet size={12} style={{ color: TEAL }} />
                      {walletConnecting ? 'Connecting…' : 'Connect Wallet'}
                    </motion.button>
                  )}
                </div>
              </div>
              {/* END TOP BAR */}

              {/* ── MAIN CONTENT ROW ────────────────────────────────────────── */}
              <div className="flex flex-col md:flex-row">

                {/* ── LEFT CONTROL PANEL ──────────────────────────────────── */}
                <div className="w-full md:w-[300px] md:shrink-0 p-5 flex flex-col gap-4
                                border-b border-white/[0.04] md:border-b-0 md:border-r md:border-white/[0.04]">

                  {/* Wager header */}
                  <div className="flex items-center justify-between">
                    <span className="text-white/40 text-[10px] font-bold tracking-[0.22em] uppercase">Wager</span>
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full"
                      style={{ background: 'rgba(153,69,255,0.1)', border: `1px solid rgba(153,69,255,0.22)` }}>
                      <span style={{ color: TEAL, fontSize: 10 }}>◎</span>
                      <span className="text-white font-black text-xs">
                        {walletBalance !== null ? `${walletBalance} SOL` : '123.12'}
                      </span>
                    </div>
                  </div>

                  {/* Wager input */}
                  <div className="relative rounded-xl"
                    style={{ background: 'rgba(0,0,0,0.55)', border: `1px solid rgba(153,69,255,0.28)`,
                             boxShadow: 'inset 0 3px 12px rgba(0,0,0,0.65)' }}>
                    <div className="flex items-center px-4 py-3 gap-2">
                      <span style={{ color: TEAL, fontSize: 18 }}>◎</span>
                      <input type="number" value={wagerInput}
                        onChange={(e) => {
                          setWagerInput(e.target.value);
                          const n = parseFloat(e.target.value);
                          if (!isNaN(n) && n > 0) setWagerAmount(clamp(n));
                        }}
                        onBlur={() => setWagerInput(String(wagerAmount))}
                        className="bg-transparent text-white text-2xl font-black w-full outline-none font-game"
                        step={0.01} min={0.01} max={100}
                      />
                    </div>
                  </div>

                  {/* MIN / ½ / ×2 / MAX */}
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: 'MIN', fn: () => applyWager(0.01) },
                      { label: '½',   fn: () => applyWager(wagerAmount / 2) },
                      { label: '×2',  fn: () => applyWager(wagerAmount * 2) },
                      { label: 'MAX', fn: () => applyWager(100) },
                    ].map(({ label, fn }) => (
                      <motion.button key={label} onClick={fn}
                        whileHover={{ scale: 1.07, filter: 'brightness(1.3)' }}
                        whileTap={{ scale: 0.89 }}
                        className="py-2 rounded-lg text-sm font-black text-white tracking-wider font-game"
                        style={woodStyle('#6B3510')}
                      >{label}</motion.button>
                    ))}
                  </div>

                  {/* Multiple Bets Slider */}
                  <div className="flex flex-col gap-2">
                    <span className="text-white/40 text-[10px] font-bold tracking-[0.22em] uppercase">Multiple Bets (1-100)</span>
                    <div className="px-4 py-2 rounded-xl"
                      style={{ background: 'rgba(0,0,0,0.5)', border: `1px solid rgba(153,69,255,0.2)`,
                               boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.55)' }}>
                      <span className="text-white font-black text-xl font-game">{multipleBets}</span>
                    </div>
                    <input type="range" min={1} max={100} value={multipleBets}
                      onChange={(e) => setMultipleBets(+e.target.value)}
                      className="w-full rounded-full"
                      style={{ background: `linear-gradient(to right,${PURPLE} ${multipleBets}%,rgba(255,255,255,0.07) ${multipleBets}%)` }}
                    />
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-3 order-[6] md:order-[0]">
                    <StatBox label="Max Payout"  value={maxPayout} />
                    <StatBox label="Total Wager" value={totalWager} />
                  </div>

                  {/* Advanced toggle */}
                  <div className="order-[7] md:order-[0]">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-white/40 text-[10px] font-bold tracking-[0.22em] uppercase">Advanced</span>
                      <motion.button onClick={() => setAdvancedOpen((o) => !o)}
                        className="relative w-11 h-6 rounded-full transition-colors duration-300"
                        style={{
                          background: advancedOpen ? '#00C853' : 'rgba(255,255,255,0.13)',
                          boxShadow:  advancedOpen ? '0 0 18px rgba(0,200,83,0.72)' : 'none',
                          border:     advancedOpen ? '1px solid rgba(0,200,83,0.55)' : '1px solid rgba(255,255,255,0.1)',
                        }}>
                        <motion.div animate={{ x: advancedOpen ? 22 : 2 }}
                          transition={{ type: 'spring', stiffness: 640, damping: 42 }}
                          className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-lg" />
                      </motion.button>
                    </div>

                    <AnimatePresence initial={false}>
                      {advancedOpen && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                          className="overflow-hidden">
                          <div className="grid grid-cols-2 gap-3 pb-1">
                            <StatBox label="Max Payout"  value="0" />
                            <StatBox label="Total Wager" value="0" />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* FLIP button — first on mobile, last on desktop */}
                  <motion.button onClick={handleFlip} disabled={isFlipping}
                    whileHover={!isFlipping ? { scale: 1.035 } : {}}
                    whileTap={!isFlipping ? { scale: 0.965 } : {}}
                    className="relative w-full py-4 rounded-xl font-black text-2xl tracking-[0.28em]
                               uppercase text-white overflow-hidden btn-shimmer font-game
                               order-[5] md:order-[10]"
                    style={{
                      backgroundImage: `url(${WOOD_URL}),linear-gradient(135deg,#9945FF 0%,#7020E8 40%,#009960 100%)`,
                      backgroundSize: '180px 90px,100% 100%',
                      backgroundBlendMode: 'overlay,normal',
                      textShadow: '0 2px 12px rgba(0,0,0,0.75)',
                      border: `1px solid ${PURPLE}dd`,
                      opacity: isFlipping ? 0.82 : 1,
                      cursor: isFlipping ? 'not-allowed' : 'pointer',
                      boxShadow: isFlipping ? 'inset 0 4px 10px rgba(0,0,0,0.65)'
                        : `inset 0 1px 0 rgba(255,255,255,0.28),inset 0 -3px 0 rgba(0,0,0,0.45),0 8px 28px ${PURPLE}77,0 0 55px ${PURPLE}33,0 0 90px ${TEAL}14`,
                    }}
                  >
                    <span className="relative z-10">{isFlipping ? '⟳  FLIPPING…' : 'FLIP'}</span>
                  </motion.button>
                </div>
                {/* END LEFT PANEL */}

                {/* ── CENTER: COIN + PLATFORM ────────────────────────────── */}
                <div className="flex-1 flex flex-col items-center justify-center py-8 md:py-12 px-4 md:px-8 relative min-h-[320px] md:min-h-[420px] order-[-1] md:order-[0]">

                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(153,69,255,0.055)_0%,transparent_68%)] pointer-events-none" />

                  <div className="relative flex flex-col items-center">

                    {/* subtle floor shadow only — no bloom */}
                    <div className="absolute pointer-events-none"
                      style={{
                        top: '55%', left: '50%', transform: 'translate(-50%,0)',
                        width: 180, height: 24, borderRadius: '50%',
                        background: 'rgba(0,0,0,0.45)',
                        filter: 'blur(12px)',
                      }}
                    />

                    {/* 3-D perspective wrapper */}
                    <div style={{ perspective: '1400px', perspectiveOrigin: '50% 50%' }}>
                      <motion.div animate={coinControls} className="w-36 h-36 md:w-52 md:h-52"
                        style={{ transformStyle: 'preserve-3d', cursor: isFlipping ? 'not-allowed' : 'pointer' }}
                        onClick={!isFlipping ? handleFlip : undefined}
                        title="Click to flip"
                      >
                        <div className="w-full h-full rounded-full flex items-center justify-center relative overflow-hidden"
                          style={{
                            background: 'radial-gradient(circle at 36% 28%,#FFF5B8 0%,#FFE033 18%,#FFD700 44%,#FFA500 68%,#C07800 100%)',
                            border: '3px solid rgba(180,130,20,0.9)',
                            boxShadow: [
                              'inset 0 7px 20px rgba(255,255,200,0.55)',
                              'inset 0 -8px 22px rgba(80,35,0,0.65)',
                              'inset 3px 0 10px rgba(0,0,0,0.2)',
                              '0 10px 28px rgba(0,0,0,0.7)',
                            ].join(', '),
                          }}
                        >
                          <div className="absolute w-[80%] h-[80%] rounded-full border-2 border-white/[0.18] pointer-events-none" />
                          <div className="absolute w-[68%] h-[68%] rounded-full border border-white/10 pointer-events-none" />
                          <div className="absolute top-[10%] left-[18%] w-[42%] h-[20%] rounded-full pointer-events-none"
                            style={{ background: 'radial-gradient(ellipse,rgba(255,255,255,0.55),transparent)', opacity: 0.45 }} />
                          <img src={SOL_LOGO} alt="Solana" className="w-[55%] h-[55%] object-contain relative z-10"
                            style={{ filter: 'brightness(0) invert(1) drop-shadow(0 1px 4px rgba(0,0,0,0.6))' }} />
                        </div>
                      </motion.div>
                    </div>

                    {/* Platform — real photo base */}
                    <div className="relative mt-[-10px] flex flex-col items-center">
                      <PlatformRing />
                      <div className="relative overflow-hidden"
                        style={{
                          width: 'clamp(180px, 60vw, 270px)', height: 54,
                          borderRadius: '50% 50% 8px 8px / 18px 18px 8px 8px',
                          border: '1.5px solid rgba(160,90,30,0.7)',
                          boxShadow: [
                            'inset 0 2px 0 rgba(255,230,150,0.22)',
                            'inset 0 -3px 6px rgba(0,0,0,0.55)',
                            '0 8px 24px rgba(0,0,0,0.7)',
                            `0 0 8px ${PURPLE}18`,
                          ].join(','),
                        }}>
                        {/* Cartoon wood SVG bar */}
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 600 80"
                          preserveAspectRatio="none"
                          className="absolute inset-0 w-full h-full pointer-events-none select-none"
                        >
                          <defs>
                            <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%"   stopColor="#E8A06A"/>
                              <stop offset="22%"  stopColor="#C47235"/>
                              <stop offset="58%"  stopColor="#9A4E20"/>
                              <stop offset="85%"  stopColor="#6F330F"/>
                              <stop offset="100%" stopColor="#4A1F05"/>
                            </linearGradient>
                            <linearGradient id="hl" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%"   stopColor="rgba(255,235,190,0.52)"/>
                              <stop offset="40%"  stopColor="rgba(255,210,140,0.18)"/>
                              <stop offset="100%" stopColor="rgba(0,0,0,0)"/>
                            </linearGradient>
                          </defs>
                          {/* Main plank */}
                          <rect x="0" y="0" width="600" height="80" rx="6" fill="url(#wg)"/>
                          {/* Grain lines */}
                          <path d="M 0 11 Q 150 10 300 12 Q 450 13 600 11"  stroke="rgba(0,0,0,0.14)" strokeWidth="1.5" fill="none"/>
                          <path d="M 0 21 Q 200 20 400 22 Q 520 23 600 21"  stroke="rgba(0,0,0,0.09)" strokeWidth="1"   fill="none"/>
                          <path d="M 0 32 Q 120 33 280 31 Q 420 30 600 32"  stroke="rgba(0,0,0,0.18)" strokeWidth="2"   fill="none"/>
                          <path d="M 0 43 Q 300 42 600 44"                   stroke="rgba(0,0,0,0.10)" strokeWidth="1.5" fill="none"/>
                          <path d="M 0 54 Q 180 55 380 53 Q 500 52 600 54"  stroke="rgba(0,0,0,0.12)" strokeWidth="1"   fill="none"/>
                          <path d="M 0 65 Q 260 64 520 66 Q 560 66 600 65"  stroke="rgba(0,0,0,0.08)" strokeWidth="1"   fill="none"/>
                          {/* Knots */}
                          <ellipse cx="72"  cy="40" rx="13" ry="10" fill="none" stroke="rgba(0,0,0,0.22)" strokeWidth="2"/>
                          <ellipse cx="72"  cy="40" rx="6"  ry="5"  fill="rgba(0,0,0,0.14)"/>
                          <ellipse cx="490" cy="36" rx="10" ry="7"  fill="none" stroke="rgba(0,0,0,0.16)" strokeWidth="1.5"/>
                          <ellipse cx="490" cy="36" rx="4"  ry="3"  fill="rgba(0,0,0,0.1)"/>
                          {/* Top bevel highlight */}
                          <rect x="0" y="0" width="600" height="7" rx="6" fill="rgba(255,235,195,0.42)"/>
                          {/* Bottom shadow edge */}
                          <rect x="0" y="73" width="600" height="7" fill="rgba(0,0,0,0.38)"/>
                          {/* Gradient overlay */}
                          <rect x="0" y="0" width="600" height="80" rx="6" fill="url(#hl)"/>
                        </svg>
                        {/* Faint neon centre line */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[1px] rounded-full pointer-events-none"
                          style={{ width: '55%', background: `linear-gradient(90deg,transparent,${PURPLE}55,${TEAL}33,transparent)` }} />
                        {/* Blinking indicator dots */}
                        {[{ left: 14, color: PURPLE }, { right: 14, color: TEAL }].map((dot, i) => (
                          <motion.div key={i} className="absolute top-1/2 w-2 h-2 rounded-full -translate-y-1/2"
                            style={{ ...(dot.left !== undefined ? { left: dot.left } : { right: (dot as any).right }), background: dot.color, boxShadow: `0 0 4px ${dot.color}` }}
                            animate={{ opacity: [0.45, 0.85, 0.45] }}
                            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut', delay: i * 0.9 }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                {/* END CENTER */}

              </div>
              {/* END MAIN ROW */}

              {/* ── BOTTOM BAR ────────────────────────────────────────────── */}
              <div className="flex flex-wrap items-center gap-2 md:gap-3 px-4 md:px-5 pt-3 pb-4"
                style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>

                {/* Utility icons */}
                <div className="flex items-center gap-2 mr-1">
                  {[
                    { Icon: HelpCircle, action: undefined },
                    { Icon: Shield,     action: undefined },
                    { Icon: muted ? VolumeX : Volume2, action: () => setMuted((m) => !m) },
                  ].map(({ Icon, action }, i) => (
                    <motion.button key={i} onClick={action}
                      whileHover={{ scale: 1.22 }} whileTap={{ scale: 0.83 }}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white/[0.28] hover:text-white/75 transition-colors"
                      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <Icon size={14} />
                    </motion.button>
                  ))}
                </div>

                {/* Win button */}
                <motion.button whileHover={{ scale: 1.03, filter: 'brightness(1.18)' }} whileTap={{ scale: 0.97 }}
                  className="flex-1 min-w-[140px] py-3 md:py-3.5 rounded-xl font-black text-[13px] md:text-[15px] tracking-wider text-white relative overflow-hidden font-game"
                  style={{
                    backgroundImage: `url(${WOOD_URL}),linear-gradient(135deg,#9945FF,#7020E8)`,
                    backgroundSize: '180px 90px,100% 100%', backgroundBlendMode: 'overlay,normal',
                    border: `1px solid ${PURPLE}cc`,
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.26),inset 0 -2px 0 rgba(0,0,0,0.42),0 4px 20px ${PURPLE}55,0 0 40px ${PURPLE}22`,
                  }}>
                  <div className="flex items-center justify-center gap-2">
                    <span style={{ color: TEAL }}>◎</span>
                    <span>SOL</span>
                    <span style={{ color: TEAL }} className="ml-2 font-black">+{potentialWin} SOL</span>
                  </div>
                </motion.button>

                {/* Loss button */}
                <motion.button whileHover={{ scale: 1.03, filter: 'brightness(1.15)' }} whileTap={{ scale: 0.97 }}
                  className="flex-1 min-w-[140px] py-3 md:py-3.5 rounded-xl font-black text-[13px] md:text-[15px] tracking-wider text-white font-game"
                  style={{
                    backgroundImage: `url(${WOOD_URL})`, backgroundSize: '180px 90px',
                    backgroundBlendMode: 'overlay', backgroundColor: '#1C0838',
                    border: '1px solid rgba(255,255,255,0.1)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.1),inset 0 -2px 0 rgba(0,0,0,0.5),0 4px 14px rgba(0,0,0,0.55)',
                  }}>
                  <div className="flex items-center justify-center gap-2">
                    <span style={{ color: TEAL }}>◎</span>
                    <span>SOL</span>
                    <span className="ml-2 font-black" style={{ color: '#FF7070' }}>−{wagerAmount} SOL</span>
                  </div>
                </motion.button>
              </div>
              {/* END BOTTOM BAR */}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
