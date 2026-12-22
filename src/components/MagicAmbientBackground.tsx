import { useEffect, useRef } from 'react';
import { SuitIcon } from './MagicVisuals';

export function MagicAmbientBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let raf = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particleCount = Math.min(54, Math.max(24, Math.floor(width / 28)));
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.9,
      vy: -(0.14 + Math.random() * 0.34),
      vx: (Math.random() - 0.5) * 0.22,
      alpha: 0.16 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.008 + Math.random() * 0.018,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.phase += p.twinkleSpeed;

        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const opacity = p.alpha * (0.55 + 0.45 * Math.sin(p.phase));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(218, 184, 96, ${opacity.toFixed(3)})`;
        ctx.fill();

        if (p.r > 1.8) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(201, 164, 76, ${(opacity * 0.18).toFixed(3)})`;
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Moving golden spotlight cones */}
      <div className="mm-ambient-spot-a absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(201,164,76,0.12)_0%,rgba(9,9,11,0)_68%)]" />
      <div className="mm-ambient-spot-b absolute top-[35%] left-[-12%] h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(201,164,76,0.09)_0%,rgba(9,9,11,0)_68%)]" />
      <div className="mm-ambient-spot-c absolute -bottom-48 right-[22%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(166,132,56,0.09)_0%,rgba(9,9,11,0)_70%)]" />

      {/* Subtle rotating arcane geometry rings */}
      <div className="absolute -top-28 -left-28 h-[380px] w-[380px] rounded-full border border-[#c9a44c]/10 animate-orbit-slow" />
      <div className="absolute -top-16 -left-16 h-[290px] w-[290px] rounded-full border border-dashed border-[#c9a44c]/8 animate-orbit-reverse" />
      <div className="absolute -bottom-36 -right-24 h-[440px] w-[440px] rounded-full border border-[#c9a44c]/8 animate-orbit-reverse" />

      {/* Floating minimalist playing card silhouettes */}
      <div className="mm-drift-card-1 hidden sm:flex absolute top-[18%] right-[4%] h-28 w-20 flex-col justify-between rounded-lg border border-[#c9a44c]/16 bg-[#141418]/40 p-2 text-[#c9a44c]/35 backdrop-blur-[1px]">
        <SuitIcon suit="spade" className="w-3.5 h-3.5" />
        <div className="self-center">
          <SuitIcon suit="spade" className="w-7 h-7" />
        </div>
        <div className="self-end rotate-180">
          <SuitIcon suit="spade" className="w-3.5 h-3.5" />
        </div>
      </div>

      <div className="mm-drift-card-2 hidden md:flex absolute top-[54%] left-[4%] h-28 w-20 flex-col justify-between rounded-lg border border-[#c9a44c]/14 bg-[#141418]/35 p-2 text-[#d45b5b]/30">
        <SuitIcon suit="diamond" className="w-3.5 h-3.5" />
        <div className="self-center">
          <SuitIcon suit="diamond" className="w-7 h-7" />
        </div>
        <div className="self-end rotate-180">
          <SuitIcon suit="diamond" className="w-3.5 h-3.5" />
        </div>
      </div>

      <div className="mm-drift-card-3 hidden lg:flex absolute bottom-[14%] right-[12%] h-24 w-16 flex-col justify-between rounded-lg border border-[#c9a44c]/12 bg-[#141418]/30 p-1.5 text-[#c9a44c]/28">
        <SuitIcon suit="club" className="w-3 h-3" />
        <div className="self-center">
          <SuitIcon suit="club" className="w-6 h-6" />
        </div>
        <div className="self-end rotate-180">
          <SuitIcon suit="club" className="w-3 h-3" />
        </div>
      </div>

      <div className="mm-drift-card-4 hidden xl:flex absolute top-[28%] left-[12%] h-24 w-16 flex-col justify-between rounded-lg border border-[#c9a44c]/12 bg-[#141418]/28 p-1.5 text-[#d45b5b]/25">
        <SuitIcon suit="heart" className="w-3 h-3" />
        <div className="self-center">
          <SuitIcon suit="heart" className="w-6 h-6" />
        </div>
        <div className="self-end rotate-180">
          <SuitIcon suit="heart" className="w-3 h-3" />
        </div>
      </div>

      {/* Drifting golden dust canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
