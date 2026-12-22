import { useEffect, useRef, useState } from 'react';
import { SafeProductImage, SuitIcon } from './MagicVisuals';

interface MagicCurtainIntroProps {
  brandName: string;
  logoUrl: string;
  tagline: string;
  onFinish: () => void;
}

type IntroPhase = 'reveal' | 'vanish' | 'reappear' | 'exit';

export function MagicCurtainIntro({
  brandName,
  logoUrl,
  tagline,
  onFinish,
}: MagicCurtainIntroProps) {
  const [phase, setPhase] = useState<IntroPhase>('reveal');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('vanish'), 1200);
    const t2 = window.setTimeout(() => setPhase('reappear'), 1750);
    const t3 = window.setTimeout(() => setPhase('exit'), 2850);
    const t4 = window.setTimeout(() => onFinish(), 3350);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [onFinish]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    type Particle = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      alpha: number;
      life: number;
      maxLife: number;
    };

    const particles: Particle[] = [];
    const spawnBurst = (count: number, speedMult = 1) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2 - 20;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
        const speed = (1.2 + Math.random() * 3.6) * speedMult;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.5,
          r: 1.4 + Math.random() * 2.8,
          alpha: 0.75 + Math.random() * 0.25,
          life: 0,
          maxLife: 42 + Math.random() * 38,
        });
      }
    };

    spawnBurst(38, 0.9);
    const burstTimer = window.setTimeout(() => spawnBurst(54, 1.3), 1220);
    const burstTimer2 = window.setTimeout(() => spawnBurst(42, 1.1), 1780);

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.965;
        p.vy *= 0.965;
        p.life += 1;
        const ratio = 1 - p.life / p.maxLife;
        if (ratio <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * ratio, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(218, 184, 96, ${p.alpha * ratio})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    tick();

    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(burstTimer);
      window.clearTimeout(burstTimer2);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const logoAnimClass =
    phase === 'reveal'
      ? 'mm-logo-reveal'
      : phase === 'vanish'
        ? 'mm-logo-vanish'
        : 'mm-logo-reappear';

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#070709] transition-opacity duration-500 ${
        phase === 'exit' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="dialog"
      aria-label={`افتتاحية ${brandName}`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(201,164,76,0.16)_0%,rgba(7,7,9,0)_62%)] pointer-events-none" />

      <div className="relative flex flex-col items-center justify-center">
        {/* Outer rotating brass astrolabe rings */}
        <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-[#c9a44c]/25 animate-orbit-slow" />
          <div className="absolute inset-4 rounded-full border border-dashed border-[#c9a44c]/30 animate-orbit-reverse" />

          {/* Fanning playing card silhouettes behind logo */}
          <div
            className="mm-card-fan-left absolute left-1/2 top-1/2 w-24 h-36 rounded-lg border border-[#c9a44c]/45 bg-[#121216] p-2 flex flex-col justify-between text-[#c9a44c] shadow-2xl"
            aria-hidden="true"
          >
            <div className="flex flex-col items-start leading-none">
              <span className="font-mono-num text-xs font-semibold">A</span>
              <SuitIcon suit="spade" className="w-3 h-3 mt-0.5" />
            </div>
            <div className="self-center">
              <SuitIcon suit="spade" className="w-7 h-7 opacity-80" />
            </div>
            <div className="self-end rotate-180 flex flex-col items-start leading-none">
              <span className="font-mono-num text-xs font-semibold">A</span>
              <SuitIcon suit="spade" className="w-3 h-3 mt-0.5" />
            </div>
          </div>

          <div
            className="mm-card-fan-right absolute left-1/2 top-1/2 w-24 h-36 rounded-lg border border-[#c9a44c]/45 bg-[#121216] p-2 flex flex-col justify-between text-[#d45b5b] shadow-2xl"
            aria-hidden="true"
          >
            <div className="flex flex-col items-start leading-none">
              <span className="font-mono-num text-xs font-semibold">A</span>
              <SuitIcon suit="diamond" className="w-3 h-3 mt-0.5" />
            </div>
            <div className="self-center">
              <SuitIcon suit="diamond" className="w-7 h-7 opacity-80" />
            </div>
            <div className="self-end rotate-180 flex flex-col items-start leading-none">
              <span className="font-mono-num text-xs font-semibold">A</span>
              <SuitIcon suit="diamond" className="w-3 h-3 mt-0.5" />
            </div>
          </div>

          {/* Center vanishing & reappearing logo */}
          <div className={`relative z-10 w-36 h-36 sm:w-44 sm:h-44 rounded-full p-1 bg-gradient-to-b from-[#dfc071] via-[#c9a44c] to-[#6f5720] shadow-[0_0_50px_rgba(201,164,76,0.28)] ${logoAnimClass}`}>
            <SafeProductImage
              src={logoUrl}
              alt={brandName}
              fallbackTitle={brandName}
              className="w-full h-full rounded-full object-cover bg-[#0b0b0e]"
            />
          </div>
        </div>

        <div
          className={`mt-6 text-center transition-all duration-700 ${
            phase === 'reappear' || phase === 'exit'
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-3'
          }`}
        >
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#f3efe6] tracking-wide">
            {brandName}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#c9a44c]">{tagline}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onFinish}
        className="absolute bottom-8 px-5 py-2 text-xs text-[#a69f92] border border-[#f3efe6]/15 rounded-md hover:border-[#c9a44c]/50 hover:text-[#f3efe6] transition-colors cursor-pointer whitespace-nowrap"
      >
        تخطي الافتتاحية
      </button>
    </div>
  );
}
