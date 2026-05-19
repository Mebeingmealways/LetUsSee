import { useEffect, useRef } from "react";
import { NATION_META } from "@/features/theme/nations";
import { useNation } from "@/features/theme/useNation";

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

type Particle = {
  x: number; y: number;
  vx: number; vy: number;
  rotation: number; rotV: number;
  w: number; h: number;
  r: number; g: number; b: number;
  alpha: number;
  shape: 0 | 1; // 0=rect, 1=circle
};

export function MatchCelebration() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { nation } = useNation();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(devicePixelRatio, 2);
    const W = canvas.offsetWidth;
    const H = canvas.offsetHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const meta = NATION_META[nation];
    const palette = [meta.primary, meta.deep, meta.accent, "#ffffff", meta.primary].map(hexToRgb);

    const CX = W / 2;
    const CY = H * 0.4;

    const N = 90;
    const particles: Particle[] = Array.from({ length: N }, (_, i) => {
      const angle = (i / N) * Math.PI * 2;
      const speed = 5 + Math.random() * 9;
      const [r, g, b] = palette[Math.floor(Math.random() * palette.length)];
      return {
        x: CX, y: CY,
        vx: Math.cos(angle) * speed * (0.4 + Math.random() * 0.8),
        vy: Math.sin(angle) * speed * (0.4 + Math.random() * 0.8) - 2,
        rotation: Math.random() * Math.PI * 2,
        rotV: (Math.random() - 0.5) * 0.22,
        w: 5 + Math.random() * 9,
        h: 3 + Math.random() * 5,
        r, g, b,
        alpha: 0.9 + Math.random() * 0.1,
        shape: (Math.random() > 0.4 ? 0 : 1) as 0 | 1,
      };
    });

    let raf: number;

    function tick() {
      ctx!.clearRect(0, 0, W, H);
      let alive = false;

      for (const p of particles) {
        if (p.alpha < 0.02) continue;
        alive = true;

        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.vx *= 0.98;
        p.rotation += p.rotV;
        p.rotV *= 0.99;
        p.alpha = Math.max(0, p.alpha - 0.01);

        ctx!.save();
        ctx!.translate(p.x, p.y);
        ctx!.rotate(p.rotation);
        ctx!.globalAlpha = p.alpha;
        ctx!.fillStyle = `rgb(${p.r},${p.g},${p.b})`;

        if (p.shape === 1) {
          ctx!.beginPath();
          ctx!.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx!.fill();
        } else {
          ctx!.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }

        ctx!.restore();
      }

      if (alive) raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [nation]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    />
  );
}
