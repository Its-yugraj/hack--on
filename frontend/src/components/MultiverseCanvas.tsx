import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
}

export function MultiverseCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Doomsday Emerald Plasma, Brushed Gold, Crimson Alert & Titanium Sparks
    const palette = ['#22C55E', '#4ADE80', '#10B981', '#D4AF37', '#DC143C', '#E2E8F0'];
    const particles: Particle[] = Array.from({ length: 84 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.48,
      vy: (Math.random() - 0.5) * 0.48 - 0.08,
      size: Math.random() * 2.3 + 0.6,
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: Math.random() * 0.6 + 0.18,
    }));

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    let tick = 0;
    const render = () => {
      tick += 0.009;
      ctx.clearRect(0, 0, width, height);

      // Doomsday Incursion Rift Rings behind hero centerpiece
      const cx = width * 0.5;
      const cy = height * 0.36;
      const baseRadius = Math.min(width, height);

      for (let r = 0; r < 4; r++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tick * (r % 2 === 0 ? 0.9 : -1.25) + r * 0.7);
        ctx.beginPath();
        const radius = baseRadius * (0.18 + r * 0.085);
        ctx.ellipse(0, 0, radius, radius * 0.44, 0.35 * r, 0, Math.PI * 2);
        if (r === 0 || r === 2) {
          ctx.strokeStyle = 'rgba(34, 197, 94, 0.18)';
        } else if (r === 1) {
          ctx.strokeStyle = 'rgba(212, 175, 55, 0.14)';
        } else {
          ctx.strokeStyle = 'rgba(220, 20, 60, 0.13)';
        }
        ctx.lineWidth = r === 0 ? 1.8 : 1.2;
        ctx.stroke();
        ctx.restore();
      }

      // Drifting plasma embers & quantum incursion mesh
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 118) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = 'rgba(34, 197, 94, 0.11)';
            ctx.globalAlpha = (1 - dist / 118) * 0.55;
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 opacity-90"
      aria-hidden="true"
    />
  );
}
