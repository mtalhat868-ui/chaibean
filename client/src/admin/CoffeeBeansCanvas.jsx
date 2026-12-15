import { useEffect, useRef } from "react";

/**
 * CoffeeBeansCanvas - Floating coffee bean particle animation with
 * automatic pause on tab blur, reduced motion respect, and mobile optimization.
 */
export default function CoffeeBeansCanvas({ mode = "dark", count = 18, className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    // Respect user's motion preferences
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animationFrameId;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    resize();
    window.addEventListener("resize", resize);

    // Refined Dark Mode palette
    const colorsDark = [
      { fill: "#2e1a11", stroke: "#47281a", seam: "#150a05", highlight: "rgba(220,185,155,0.22)" },
      { fill: "#3a2014", stroke: "#54301f", seam: "#190d07", highlight: "rgba(235,195,165,0.20)" },
      { fill: "#27150e", stroke: "#3d1f14", seam: "#120704", highlight: "rgba(210,175,145,0.18)" },
      { fill: "#442618", stroke: "#5e3522", seam: "#1f0f08", highlight: "rgba(240,205,175,0.22)" },
    ];

    // Refined Light Mode palette
    const colorsLight = [
      { fill: "#54301d", stroke: "#6e3f26", seam: "#261309", highlight: "rgba(255,255,255,0.26)" },
      { fill: "#633821", stroke: "#7d472a", seam: "#2e160b", highlight: "rgba(255,248,238,0.24)" },
      { fill: "#462616", stroke: "#5d331d", seam: "#1e0e06", highlight: "rgba(255,255,255,0.22)" },
      { fill: "#6d3e25", stroke: "#884e2e", seam: "#33190c", highlight: "rgba(255,250,240,0.28)" },
    ];

    const isLight = mode === "light";
    const palette = isLight ? colorsLight : colorsDark;

    const baseBeanSize = 22.5;
    const initialScale = 1.0;
    const finalScale = 1.16;
    const growthDelay = 1200;
    const growthDuration = 2400;

    const effectiveCount = width < 768 ? Math.min(count, 8) : count;
    const isMobileViewport = width < 768;
    const beans = [];

    for (let i = 0; i < effectiveCount; i++) {
      const color = palette[i % palette.length];
      const depth = 0.88 + Math.random() * 0.18;
      const baseOpacity = isMobileViewport ? 0.07 : isLight ? 0.55 : 0.65;
      beans.push({
        x: Math.random() * (width || 800),
        y: Math.random() * (height || 600),
        baseSize: (baseBeanSize + (Math.random() - 0.5) * 4) * depth,
        aspectRatio: 1.34 + Math.random() * 0.12,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.008,
        vy: -(0.18 + Math.random() * 0.22) * depth,
        vx: (Math.random() - 0.5) * 0.12,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.012 + Math.random() * 0.012,
        swayAmp: 0.35 + Math.random() * 0.35,
        opacity: baseOpacity * depth,
        color,
      });
    }

    function drawBean(b, scaleFactor) {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rotation);
      ctx.globalAlpha = b.opacity;

      const size = b.baseSize * scaleFactor;
      const rx = size * 0.5 * b.aspectRatio;
      const ry = size * 0.5;

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = b.color.fill;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = b.color.stroke;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-rx * 0.82, 0);
      ctx.bezierCurveTo(-rx * 0.3, -ry * 0.45, rx * 0.3, ry * 0.45, rx * 0.82, 0);
      ctx.strokeStyle = b.color.seam;
      ctx.lineWidth = Math.max(1.4, size * 0.08);
      ctx.stroke();

      ctx.restore();
    }

    let lastTime = performance.now();
    const startTime = performance.now();

    function render(currentTime) {
      if (document.hidden) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      const delta = Math.min((currentTime - lastTime) / 1000, 0.1);
      lastTime = currentTime;

      const elapsed = currentTime - startTime;
      let currentScale = initialScale;
      if (elapsed > growthDelay) {
        const growthProgress = Math.min(1, (elapsed - growthDelay) / growthDuration);
        const ease = 1 - Math.pow(1 - growthProgress, 3);
        currentScale = initialScale + (finalScale - initialScale) * ease;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < beans.length; i++) {
        const b = beans[i];
        b.swayPhase += b.swaySpeed * delta * 60;
        b.x += (b.vx + Math.sin(b.swayPhase) * b.swayAmp) * delta * 60;
        b.y += b.vy * delta * 60;
        b.rotation += b.rotSpeed * delta * 60;

        const pad = b.baseSize * 2.5 + 15;
        if (b.y < -pad) {
          b.y = height + pad;
          b.x = Math.random() * width;
        } else if (b.y > height + pad) {
          b.y = -pad;
        }

        if (b.x < -pad) {
          b.x = width + pad;
        } else if (b.x > width + pad) {
          b.x = -pad;
        }

        drawBean(b, currentScale);
      }

      animationFrameId = requestAnimationFrame(render);
    }

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resize);
    };
  }, [mode, count]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 h-full w-full will-change-transform ${className}`}
      aria-hidden="true"
    />
  );
}
