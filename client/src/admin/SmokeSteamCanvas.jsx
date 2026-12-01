import { useEffect, useRef } from "react";

/**
 * SmokeSteamCanvas - Delicate, realistic coffee & tea steam animation
 * 
 * Features:
 * - Gentle atmospheric steam rising smoothly like hot handcrafted espresso/chai
 * - Ethereal, semi-transparent billowing plumes using soft radial gradients
 * - Gradual fadeIn when the login page initially opens
 * - Continuous, lightweight background movement without obstructing background image or UI
 * - Hardware accelerated & battery efficient (pure 2D canvas with particle recycling)
 */
export default function SmokeSteamCanvas({ mode = "light", className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animId;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function handleResize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    handleResize();
    window.addEventListener("resize", handleResize);

    const isDark = mode === "dark";

    // Steam color tones: soft warm ivory vapor (never thick or murky)
    const steamColor = isDark
      ? { r: 240, g: 230, b: 218 }
      : { r: 255, g: 250, b: 242 };

    const particleCount = 24;
    const particles = [];

    // Helper to spawn or reset a steam particle
    function createParticle(initialSpawn = false) {
      const centerX = width * 0.5;
      // Spread across lower-center area (where café cups & roasters sit)
      const x = (Math.random() - 0.5) * (width * 0.75) + centerX;
      const y = initialSpawn
        ? Math.random() * height
        : height * (0.65 + Math.random() * 0.35);

      const maxLife = 320 + Math.random() * 220; // in frames
      const initialSize = 45 + Math.random() * 40;
      const finalSize = initialSize * (2.2 + Math.random() * 0.8);

      return {
        x,
        y,
        originX: x,
        life: initialSpawn ? Math.random() * maxLife : 0,
        maxLife,
        initialSize,
        finalSize,
        size: initialSize,
        // Gentle upward drift
        vy: -(0.55 + Math.random() * 0.65),
        // Soft organic curl / sway
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.012 + Math.random() * 0.014,
        swayAmp: 0.8 + Math.random() * 1.2,
        // Peak opacity: delicate and translucent (0.04 to 0.11)
        peakAlpha: isDark ? 0.055 + Math.random() * 0.045 : 0.08 + Math.random() * 0.06,
        currentAlpha: 0,
      };
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(createParticle(true));
    }

    // Gradual fadeIn on page open (Requirement: "appear gradually, creating a soft atmospheric effect")
    const startTime = performance.now();
    const fadeInDuration = 2000; // 2 seconds smooth introduction

    let lastTime = performance.now();

    function render(currentTime) {
      if (document.hidden) {
        animId = requestAnimationFrame(render);
        return;
      }
      const delta = Math.min((currentTime - lastTime) / 1000, 0.1);
      lastTime = currentTime;

      const elapsed = currentTime - startTime;
      const globalFade = Math.min(1, elapsed / fadeInDuration);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        p.life += delta * 60;
        if (p.life >= p.maxLife || p.y < -p.size * 2) {
          // Recycle particle at the bottom
          const fresh = createParticle(false);
          Object.assign(p, fresh);
        }

        const progress = p.life / p.maxLife;

        // Expansion: steam naturally disperses outwards as it rises
        p.size = p.initialSize + (p.finalSize - p.initialSize) * Math.pow(progress, 0.8);

        // Kinematics: natural curling motion
        p.swayPhase += p.swaySpeed * delta * 60;
        p.x = p.originX + Math.sin(p.swayPhase) * (p.swayAmp * (15 + progress * 35));
        p.y += p.vy * delta * 60;

        // Bell-curve opacity envelope: rises, peaks softly, then gently dissipates into thin air
        let alphaCurve;
        if (progress < 0.25) {
          alphaCurve = progress / 0.25; // fade in
        } else if (progress < 0.6) {
          alphaCurve = 1.0; // peak
        } else {
          alphaCurve = Math.max(0, 1.0 - (progress - 0.6) / 0.4); // fade out
        }

        p.currentAlpha = p.peakAlpha * alphaCurve * globalFade;

        if (p.currentAlpha > 0.005) {
          ctx.save();
          const drawX = p.x * dpr;
          const drawY = p.y * dpr;
          const drawRadius = p.size * dpr;

          // Soft volumetric radial gradient: dense center feathering out to invisible edge
          const grad = ctx.createRadialGradient(
            drawX,
            drawY,
            0,
            drawX,
            drawY,
            drawRadius
          );
          grad.addColorStop(0, `rgba(${steamColor.r}, ${steamColor.g}, ${steamColor.b}, ${p.currentAlpha})`);
          grad.addColorStop(0.35, `rgba(${steamColor.r}, ${steamColor.g}, ${steamColor.b}, ${p.currentAlpha * 0.65})`);
          grad.addColorStop(0.7, `rgba(${steamColor.r}, ${steamColor.g}, ${steamColor.b}, ${p.currentAlpha * 0.2})`);
          grad.addColorStop(1, `rgba(${steamColor.r}, ${steamColor.g}, ${steamColor.b}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(drawX, drawY, drawRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      animId = requestAnimationFrame(render);
    }

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 h-full w-full will-change-transform ${className}`}
      aria-hidden="true"
    />
  );
}
