import { useEffect, useRef } from "react";
import { useNation } from "@/features/theme/useNation";
import { NATION_META, type Nation } from "@/features/theme/nations";

/**
 * Lightweight canvas backdrop — ~60 particles whose behavior changes per nation.
 * Runs at requestAnimationFrame; pauses when document is hidden.
 */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  hue: number;
  alpha: number;
}

function nationConfig(nation: Nation, w: number, h: number) {
  switch (nation) {
    case "water":
      return {
        count: 70,
        spawn(): Particle {
          return {
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.2,
            vy: 0.1 + Math.random() * 0.3,
            r: 1 + Math.random() * 2.5,
            life: 1,
            hue: 200 + Math.random() * 30,
            alpha: 0.25 + Math.random() * 0.45,
          };
        },
        update(p: Particle) {
          p.x += p.vx + Math.sin((p.y + p.life * 60) / 60) * 0.4;
          p.y += p.vy;
          if (p.y > h + 10 || p.x < -10 || p.x > w + 10) {
            p.x = Math.random() * w;
            p.y = -10;
          }
        },
      };
    case "fire":
      return {
        count: 80,
        spawn(): Particle {
          return {
            x: Math.random() * w,
            y: h + Math.random() * 20,
            vx: (Math.random() - 0.5) * 0.4,
            vy: -(0.4 + Math.random() * 0.9),
            r: 0.8 + Math.random() * 2,
            life: 1,
            hue: 5 + Math.random() * 35,
            alpha: 0.3 + Math.random() * 0.5,
          };
        },
        update(p: Particle) {
          p.x += p.vx + Math.sin((p.y + p.life * 80) / 40) * 0.3;
          p.y += p.vy;
          p.alpha -= 0.0025;
          p.r *= 0.997;
          if (p.alpha <= 0 || p.y < -20) {
            const fresh = nationConfig("fire", w, h).spawn();
            Object.assign(p, fresh);
          }
        },
      };
    case "wind":
      return {
        count: 55,
        spawn(): Particle {
          return {
            x: Math.random() * w,
            y: Math.random() * h,
            vx: 0.5 + Math.random() * 1.4,
            vy: (Math.random() - 0.5) * 0.2,
            r: 0.6 + Math.random() * 1.4,
            life: 1,
            hue: 260 + Math.random() * 40,
            alpha: 0.2 + Math.random() * 0.4,
          };
        },
        update(p: Particle) {
          p.x += p.vx;
          p.y += p.vy + Math.sin(p.x / 80) * 0.15;
          if (p.x > w + 20) p.x = -20;
        },
      };
    case "earth":
      return {
        count: 45,
        spawn(): Particle {
          return {
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.2,
            vy: (Math.random() - 0.5) * 0.1,
            r: 1 + Math.random() * 2.4,
            life: 1,
            hue: 28 + Math.random() * 18,
            alpha: 0.18 + Math.random() * 0.3,
          };
        },
        update(p: Particle) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
        },
      };
  }
}

export function NationBackdrop() {
  const { nation } = useNation();
  const ref = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let w = 0;
    let h = 0;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      if (!canvas) return;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let cfg = nationConfig(nation, w, h);
    particlesRef.current = Array.from({ length: cfg.count }, () => cfg.spawn());

    function step() {
      if (!ctx) return;
      if (document.hidden) {
        rafRef.current = requestAnimationFrame(step);
        return;
      }
      cfg = nationConfig(nation, w, h);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (const p of particlesRef.current) {
        cfg.update(p);
        ctx.beginPath();
        ctx.fillStyle = `hsla(${p.hue}, 80%, 65%, ${p.alpha})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafRef.current = requestAnimationFrame(step);
    }
    step();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, [nation]);

  return (
    <canvas
      ref={ref}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      aria-hidden
      style={{
        background: `radial-gradient(ellipse at top, rgb(${NATION_META[nation].deep
          .slice(1)
          .match(/.{2}/g)!
          .map((h) => parseInt(h, 16))
          .join(" ")} / 0.45), transparent 65%), radial-gradient(ellipse at bottom, rgb(${NATION_META[
          nation
        ].primary
          .slice(1)
          .match(/.{2}/g)!
          .map((h) => parseInt(h, 16))
          .join(" ")} / 0.22), transparent 65%), #07091a`,
      }}
    />
  );
}
