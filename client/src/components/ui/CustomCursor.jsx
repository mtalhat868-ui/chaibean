import { useEffect, useState } from "react";

/**
 * Subtle desktop-only custom cursor that expands over [data-cursor="View"|"Add"] elements.
 * Automatically disabled on touch devices and when prefers-reduced-motion is active.
 */
export default function CustomCursor() {
  const [state, setState] = useState({ x: -100, y: -100, label: "", active: false, visible: false });

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isTouch || reduced) return undefined;

    const onMove = (e) => {
      const target = e.target?.closest?.("[data-cursor]");
      const label = target?.getAttribute("data-cursor") || "";
      setState({
        x: e.clientX,
        y: e.clientY,
        label,
        active: Boolean(target),
        visible: true,
      });
    };

    const onLeave = () => setState((prev) => ({ ...prev, visible: false }));

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  if (!state.visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[110] hidden lg:flex items-center justify-center rounded-full transition-[width,height,background-color,opacity] duration-200 ease-out"
      style={{
        transform: `translate3d(${state.x}px, ${state.y}px, 0) translate(-50%, -50%)`,
        width: state.active ? 64 : 10,
        height: state.active ? 64 : 10,
        backgroundColor: state.active ? "var(--cb-brand)" : "var(--cb-ink)",
        opacity: state.active ? 0.92 : 0.45,
        color: "#FFFFFF",
      }}
    >
      {state.active && state.label && (
        <span className="text-[11px] font-bold uppercase tracking-wider">
          {state.label}
        </span>
      )}
    </div>
  );
}
