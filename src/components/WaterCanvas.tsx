import React, { useEffect, useRef } from 'react';
import { MarineTheme } from '../engine/themes';
import { QualityClass } from '../engine/types';

interface WaterCanvasProps {
  classification: QualityClass;
  turbidity: number; // 0 - 100
  dissolvedOxygen: number; // 0 - 14
  score: number; // 0 - 100
  theme: MarineTheme;
  className?: string;
}

interface Palette {
  topBg: string;
  bottomBg: string;
  wave1: string;
  wave2: string;
  wave3: string;
  crest1: string;
  crest2: string;
  particle1: string;
  particle2: string;
  glow1: string;
  glow2: string;
  caustic: string;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getWaterPalette(classification: QualityClass, theme: MarineTheme): Palette {
  switch (classification) {
    case 'Excellent':
      return {
        topBg: theme.canvasTop,
        bottomBg: theme.canvasBottom,
        wave1: hexToRgba(theme.accent, 0.24),
        wave2: hexToRgba(theme.accent2, 0.19),
        wave3: hexToRgba(theme.accent3, 0.15),
        crest1: hexToRgba(theme.accent, 0.72),
        crest2: hexToRgba(theme.accent2, 0.5),
        particle1: hexToRgba(theme.accent, 0.85),
        particle2: hexToRgba(theme.accent2, 0.72),
        glow1: hexToRgba(theme.accent, 0.22),
        glow2: hexToRgba(theme.accent2, 0.2),
        caustic: theme.causticColor,
      };
    case 'Good':
      return {
        topBg: theme.canvasTop,
        bottomBg: theme.canvasBottom,
        wave1: hexToRgba(theme.accent3, 0.24),
        wave2: hexToRgba(theme.accent, 0.18),
        wave3: hexToRgba(theme.accent2, 0.14),
        crest1: hexToRgba(theme.accent3, 0.68),
        crest2: hexToRgba(theme.accent, 0.45),
        particle1: hexToRgba(theme.accent3, 0.8),
        particle2: hexToRgba(theme.accent2, 0.65),
        glow1: hexToRgba(theme.accent3, 0.2),
        glow2: hexToRgba(theme.accent2, 0.18),
        caustic: theme.causticColor,
      };
    case 'Moderate':
      return {
        topBg: '#12152E',
        bottomBg: '#231D3A',
        wave1: 'rgba(255, 176, 32, 0.24)',
        wave2: hexToRgba(theme.accent2, 0.17),
        wave3: 'rgba(255, 176, 32, 0.12)',
        crest1: 'rgba(255, 196, 77, 0.7)',
        crest2: hexToRgba(theme.accent2, 0.42),
        particle1: 'rgba(255, 196, 77, 0.78)',
        particle2: hexToRgba(theme.accent, 0.55),
        glow1: 'rgba(255, 176, 32, 0.18)',
        glow2: hexToRgba(theme.accent2, 0.16),
        caustic: 'rgba(255, 176, 32, 0.06)',
      };
    case 'Poor':
      return {
        topBg: '#1B1128',
        bottomBg: '#301729',
        wave1: 'rgba(255, 138, 61, 0.27)',
        wave2: 'rgba(255, 92, 119, 0.21)',
        wave3: 'rgba(255, 176, 32, 0.14)',
        crest1: 'rgba(255, 152, 85, 0.72)',
        crest2: 'rgba(255, 92, 119, 0.48)',
        particle1: 'rgba(255, 152, 85, 0.82)',
        particle2: 'rgba(255, 92, 119, 0.7)',
        glow1: 'rgba(255, 138, 61, 0.2)',
        glow2: 'rgba(255, 92, 119, 0.18)',
        caustic: 'rgba(255, 138, 61, 0.06)',
      };
    case 'Critical':
      return {
        topBg: '#200D1E',
        bottomBg: '#361224',
        wave1: 'rgba(255, 77, 109, 0.30)',
        wave2: 'rgba(255, 138, 61, 0.20)',
        wave3: 'rgba(167, 139, 250, 0.14)',
        crest1: 'rgba(255, 92, 122, 0.82)',
        crest2: 'rgba(255, 159, 28, 0.52)',
        particle1: 'rgba(255, 92, 122, 0.88)',
        particle2: 'rgba(255, 176, 32, 0.72)',
        glow1: 'rgba(255, 77, 109, 0.24)',
        glow2: 'rgba(255, 159, 28, 0.18)',
        caustic: 'rgba(255, 77, 109, 0.07)',
      };
  }
}

export const WaterCanvas: React.FC<WaterCanvasProps> = ({
  classification,
  turbidity,
  dissolvedOxygen,
  score,
  theme,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ classification, turbidity, dissolvedOxygen, score, theme });
  propsRef.current = { classification, turbidity, dissolvedOxygen, score, theme };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;

    // Interactive pointer ripples
    const pointerRipples: { x: number; y: number; age: number }[] = [];
    let lastSpawn = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion) return;
      const now = performance.now();
      if (now - lastSpawn < 110) return;
      lastSpawn = now;
      const rect = canvas.getBoundingClientRect();
      pointerRipples.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        age: 0,
      });
      if (pointerRipples.length > 8) pointerRipples.shift();
    };

    canvas.addEventListener('pointermove', onPointerMove);

    // Bioluminescent plankton & dissolved oxygen particles
    const particles = Array.from({ length: 48 }, (_, idx) => ({
      x: ((idx * 173.7) % 1000) / 1000,
      y: ((idx * 317.3) % 1000) / 1000,
      r: 1.3 + ((idx * 19) % 28) / 10,
      speedY: 0.00024 + ((idx * 7) % 14) * 0.00004,
      driftX: (idx % 2 === 0 ? 1 : -1) * (0.00012 + (idx % 5) * 0.00004),
      phase: idx * 0.75,
      alt: idx % 3 === 0,
    }));

    // Ambient harmonic surface ripples
    const ripples = [
      { x: 0.24, y: 0.62, phase: 0 },
      { x: 0.72, y: 0.48, phase: 0.38 },
      { x: 0.48, y: 0.76, phase: 0.74 },
    ];

    // Shimmering diagonal light caustics
    const caustics = [
      { x: 0.18, w: 72, speed: 0.008, phase: 0.2 },
      { x: 0.44, w: 96, speed: 0.006, phase: 1.5 },
      { x: 0.74, w: 84, speed: 0.009, phase: 2.9 },
      { x: 0.88, w: 58, speed: 0.007, phase: 4.1 },
    ];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let t = 0;

    const draw = () => {
      const {
        classification: cls,
        turbidity: turb,
        dissolvedOxygen: doVal,
        theme: currentTheme,
      } = propsRef.current;
      const pal = getWaterPalette(cls, currentTheme);

      // Deep bioluminescent gradient backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, width * 0.8, height);
      bgGrad.addColorStop(0, pal.topBg);
      bgGrad.addColorStop(1, pal.bottomBg);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Dual radial aurora / abyssal glows
      const glow1 = ctx.createRadialGradient(
        width * 0.82,
        height * 0.2,
        12,
        width * 0.82,
        height * 0.2,
        Math.max(width * 0.5, 240)
      );
      glow1.addColorStop(0, pal.glow1);
      glow1.addColorStop(1, 'rgba(6, 9, 26, 0)');
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, width, height);

      const glow2 = ctx.createRadialGradient(
        width * 0.25,
        height * 0.85,
        10,
        width * 0.25,
        height * 0.85,
        Math.max(width * 0.45, 220)
      );
      glow2.addColorStop(0, pal.glow2);
      glow2.addColorStop(1, 'rgba(6, 9, 26, 0)');
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, width, height);

      // Underwater caustic sunbeam shafts
      for (const ray of caustics) {
        const sway = Math.sin(t * ray.speed + ray.phase) * 32;
        const topX = ray.x * width + sway;
        const grad = ctx.createLinearGradient(topX, 0, topX - 55, height * 0.92);
        grad.addColorStop(0, pal.caustic);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.beginPath();
        ctx.moveTo(topX - ray.w * 0.35, 0);
        ctx.lineTo(topX + ray.w * 0.35, 0);
        ctx.lineTo(topX + ray.w * 0.9 - 70, height);
        ctx.lineTo(topX - ray.w * 0.9 - 70, height);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // Layered iridescent ocean waves
      const chopFactor = 1 + (turb / 100) * 0.72;
      const drawWave = (
        baseY: number,
        amp: number,
        freq: number,
        speed: number,
        fill: string,
        crestColor?: string
      ) => {
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 12) {
          const y =
            baseY +
            Math.sin(x * freq + t * speed) * amp * chopFactor +
            Math.cos(x * freq * 0.62 - t * speed * 0.75) * (amp * 0.48);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();

        if (crestColor) {
          ctx.beginPath();
          for (let x = 0; x <= width; x += 12) {
            const y =
              baseY +
              Math.sin(x * freq + t * speed) * amp * chopFactor +
              Math.cos(x * freq * 0.62 - t * speed * 0.75) * (amp * 0.48);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = crestColor;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      };

      drawWave(height * 0.54, 13, 0.0068, 0.018, pal.wave3);
      drawWave(height * 0.65, 16, 0.0092, 0.025, pal.wave2, pal.crest2);
      drawWave(height * 0.76, 11, 0.0118, 0.032, pal.wave1, pal.crest1);

      // Ambient surface ripples
      for (const rp of ripples) {
        const progress = (t * 0.0042 + rp.phase) % 1;
        const radius = 14 + progress * 82;
        const alpha = (1 - progress) * 0.3;
        ctx.beginPath();
        ctx.ellipse(rp.x * width, rp.y * height, radius, radius * 0.4, 0, 0, Math.PI * 2);
        ctx.strokeStyle = pal.crest1.replace(/[\d.]+\)$/, `${alpha.toFixed(3)})`);
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // Interactive pointer hover ripples
      for (let i = pointerRipples.length - 1; i >= 0; i--) {
        const pr = pointerRipples[i];
        pr.age += 0.022;
        if (pr.age >= 1) {
          pointerRipples.splice(i, 1);
          continue;
        }
        const radius = 10 + pr.age * 64;
        const alpha = (1 - pr.age) * 0.42;
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, radius, radius * 0.5, 0, 0, Math.PI * 2);
        ctx.strokeStyle = pal.crest1.replace(/[\d.]+\)$/, `${alpha.toFixed(3)})`);
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      // Glowing bioluminescent particles with soft bloom halos
      const activeParticles = Math.min(
        particles.length,
        Math.max(18, Math.round(20 + (doVal / 14) * 14 + (turb / 100) * 12))
      );

      for (let i = 0; i < activeParticles; i++) {
        const p = particles[i];
        if (!reducedMotion) {
          p.y -= p.speedY;
          p.x += p.driftX + Math.sin(t * 0.015 + p.phase) * 0.0002;
          if (p.y < -0.05) p.y = 1.05;
          if (p.x < 0) p.x = 1;
          if (p.x > 1) p.x = 0;
        }
        const px = p.x * width;
        const py = p.y * height;
        const pColor = p.alt ? pal.particle2 : pal.particle1;

        // Soft halo
        ctx.beginPath();
        ctx.arc(px, py, p.r * 3.1, 0, Math.PI * 2);
        ctx.fillStyle = pColor.replace(/[\d.]+\)$/, '0.13)');
        ctx.fill();

        // Bright core
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = pColor;
        ctx.fill();
      }

      if (!reducedMotion) {
        t += 1;
        animId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.cancelAnimationFrame(animId);
      canvas.removeEventListener('pointermove', onPointerMove);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label={`Animated water quality field reflecting ${classification} water condition`}
      className={`block w-full h-full ${className}`}
    />
  );
};
