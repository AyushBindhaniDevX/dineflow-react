import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bluetooth,
  Calculator,
  CheckCircle2,
  Flame,
  Gamepad2,
  QrCode,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { playKitchenBellChime } from '../services/sound';

export const LandingPage: React.FC = () => {
  const [tic, setTic] = useState<(string | null)[]>(Array(9).fill(null));
  const [kdsBumped, setKdsBumped] = useState(false);

  const handleTicClick = (idx: number) => {
    if (tic[idx]) return;
    const next = [...tic];
    next[idx] = 'X';
    const empties = next.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
    if (empties.length > 0) {
      const cpu = empties[Math.floor(Math.random() * empties.length)];
      next[cpu] = 'O';
    }
    setTic(next);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 relative overflow-hidden">
      {/* Radial ambient glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[1100px] h-[600px] rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #3b82f6, #06b6d4, transparent 70%)' }}
      />

      {/* Single Floating Liquid Glass Navbar */}
      <header className="sticky top-4 z-40 px-4">
        <nav className="max-w-5xl mx-auto h-16 px-5 rounded-full bg-slate-900/75 backdrop-blur-xl border border-white/15 shadow-2xl flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 font-display font-bold text-white text-lg">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-md">
              <UtensilsCrossed className="w-4 h-4 text-white" />
            </span>
            <span>DineFlow</span>
          </Link>

          <div className="hidden md:flex items-center gap-1 text-xs font-medium text-slate-300">
            <a href="#live-bento" className="px-3 py-2 rounded-full hover:bg-white/10 hover:text-white transition">
              Live UI Bento
            </a>
            <Link to="/pos" className="px-3 py-2 rounded-full hover:bg-white/10 hover:text-white transition">
              Touch POS
            </Link>
            <Link to="/kitchen" className="px-3 py-2 rounded-full hover:bg-white/10 hover:text-white transition">
              Kitchen KDS
            </Link>
            <Link to="/q/T-01" className="px-3 py-2 rounded-full hover:bg-white/10 hover:text-white transition">
              Guest QR Demo
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/15 transition"
            >
              Dashboard
            </Link>
            <Link
              to="/pos"
              className="px-4 py-2 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-blue-600/30 transition"
            >
              <span>Launch POS</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center relative z-10">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-semibold mb-6">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>DineFlow Cloud React OS &bull; Ready for Vercel HTTPS &amp; Web Bluetooth</span>
        </div>

        <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight mb-6 bg-gradient-to-b from-white via-slate-100 to-blue-300 bg-clip-text text-transparent">
          Run your restaurant.
          <br />
          Smarter. Faster. Calmer.
        </h1>

        <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto mb-8 leading-relaxed">
          One unified React platform connecting guest QR ordering, wait-time arcade games, paperless KDS,
          zero-reload touch POS billing, and native Cat Printer / ESC/POS Web Bluetooth auto-printing.
        </p>

        <div className="flex flex-wrap justify-center gap-3 mb-8">
          <Link
            to="/pos"
            className="px-6 py-3.5 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold text-sm flex items-center gap-2 shadow-xl shadow-blue-600/30 hover:brightness-110 transition"
          >
            <Calculator className="w-4 h-4" />
            <span>Open Counter POS Terminal</span>
          </Link>
          <Link
            to="/q/T-01"
            className="px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm flex items-center gap-2 transition"
          >
            <QrCode className="w-4 h-4 text-cyan-400" />
            <span>Try Guest QR Menu (Table T-01)</span>
          </Link>
        </div>

        <div className="flex flex-wrap justify-center gap-6 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Cat Printer (SC03h) BLE Ready
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Real-Time Cross-Tab Broadcast Sync
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Zero-Backend Vercel Ready
          </span>
        </div>
      </section>

      {/* Interactive Live UI Bento */}
      <section id="live-bento" className="max-w-5xl mx-auto px-6 pb-20 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Card 1: Playable Guest Arcade */}
          <div className="md:col-span-5 rounded-3xl bg-slate-900/80 border border-white/10 p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                <Gamepad2 className="w-3.5 h-3.5" /> Guest Wait-Time Arcade
              </span>
              <button
                type="button"
                onClick={() => setTic(Array(9).fill(null))}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Reset
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-3">
              Guests unlock playable games automatically after placing a QR order while the kitchen prepares fresh dishes.
            </p>
            <div className="grid grid-cols-3 gap-2 max-w-[190px] mx-auto w-full my-2">
              {tic.map((cell, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleTicClick(i)}
                  className="aspect-square rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 font-display font-extrabold text-xl flex items-center justify-center cursor-pointer"
                >
                  <span className={cell === 'X' ? 'text-cyan-400' : 'text-rose-400'}>{cell}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Card 2: Interactive KDS Chime + Bluetooth Highlights */}
          <div className="md:col-span-7 rounded-3xl bg-slate-900/80 border border-white/10 p-6 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-400/30">
                <Flame className="w-3.5 h-3.5" /> Paperless KDS &amp; Bluetooth Auto-Print
              </span>
              <span className="text-xs font-mono text-emerald-400">HTTPS Ready on Vercel</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-white/10 space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span>#KOT-104 &bull; Table T-03</span>
                <span className={kdsBumped ? 'text-emerald-400' : 'text-amber-400'}>
                  {kdsBumped ? 'READY FOR PICKUP' : 'PREPARING'}
                </span>
              </div>
              <div className="text-xs text-slate-300 font-mono">
                2x Paneer Tikka Skewers &bull; Tandoor
                <br />
                1x Classic Cappuccino &bull; Barista
              </div>
              <button
                type="button"
                onClick={() => {
                  playKitchenBellChime(true);
                  setKdsBumped(true);
                  setTimeout(() => setKdsBumped(false), 2500);
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer transition"
              >
                Bump Ticket &amp; Ring Kitchen Bell
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <div className="font-bold text-white flex items-center gap-1.5 mb-1">
                  <Bluetooth className="w-3.5 h-3.5 text-blue-400" /> Direct Web Bluetooth
                </div>
                <div className="text-slate-400">
                  Built-in opuu/cat-printer driver (0xae30) + ESC/POS BLE + Serial. Zero reloads in POS!
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <div className="font-bold text-white flex items-center gap-1.5 mb-1">
                  <QrCode className="w-3.5 h-3.5 text-emerald-400" /> Multi-Tab Live Sync
                </div>
                <div className="text-slate-400">
                  Open /q/T-01 &amp; /kitchen side-by-side to watch QR orders arrive instantaneously.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
