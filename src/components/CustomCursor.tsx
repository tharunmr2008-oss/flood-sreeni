import { useEffect, useRef, useState } from "react";

interface RippleItem {
  id: number;
  x: number;
  y: number;
}

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const [ripples, setRipples] = useState<RippleItem[]>([]);

  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  const mousePos = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const rafId = useRef<number | null>(null);

  useEffect(() => {
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    const noHover = window.matchMedia("(hover: none)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const checkEligibility = () => {
      const isTouchOnly = coarsePointer.matches || noHover.matches;
      setEnabled(!isTouchOnly && !reducedMotion.matches);
    };

    checkEligibility();
    coarsePointer.addEventListener("change", checkEligibility);
    noHover.addEventListener("change", checkEligibility);
    reducedMotion.addEventListener("change", checkEligibility);

    return () => {
      coarsePointer.removeEventListener("change", checkEligibility);
      noHover.removeEventListener("change", checkEligibility);
      reducedMotion.removeEventListener("change", checkEligibility);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const isInteractiveElement = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest(
          'a, button, select, input, textarea, [role="button"], [data-cursor-interactive="true"]'
        )
      );
    };

    const handleMouseMove = (e: MouseEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
      if (!visible) setVisible(true);

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }

      setHoverInteractive(isInteractiveElement(e.target));
    };

    const handleMouseLeave = () => {
      setVisible(false);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 540);
    };

    const animateRing = () => {
      ringPos.current.x += (mousePos.current.x - ringPos.current.x) * 0.18;
      ringPos.current.y += (mousePos.current.y - ringPos.current.y) * 0.18;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0) translate(-50%, -50%)`;
      }

      rafId.current = window.requestAnimationFrame(animateRing);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    rafId.current = window.requestAnimationFrame(animateRing);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("pointerdown", handlePointerDown);
      if (rafId.current !== null) {
        window.cancelAnimationFrame(rafId.current);
      }
    };
  }, [enabled, visible]);

  if (!enabled) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
      aria-hidden="true"
    >
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 rounded-full border transition-[width,height,border-color,background-color,opacity,box-shadow] duration-200 will-change-transform ${
          visible ? "opacity-100" : "opacity-0"
        } ${
          hoverInteractive
            ? "h-12 w-12 border-cyan-300/80 bg-cyan-400/10 shadow-[0_0_24px_rgba(34,211,238,0.35)]"
            : "h-9 w-9 border-cyan-400/45 bg-transparent shadow-[0_0_12px_rgba(34,211,238,0.12)]"
        }`}
      />

      <div
        ref={dotRef}
        className={`fixed top-0 left-0 rounded-full bg-cyan-300 transition-[width,height,opacity,box-shadow] duration-150 will-change-transform ${
          visible ? "opacity-100" : "opacity-0"
        } ${
          hoverInteractive
            ? "h-2.5 w-2.5 shadow-[0_0_14px_rgba(34,211,238,0.95)]"
            : "h-2 w-2 shadow-[0_0_10px_rgba(34,211,238,0.8)]"
        }`}
      />

      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          style={{ left: ripple.x, top: ripple.y }}
          className="fixed h-9 w-9 rounded-full border border-cyan-300/75 animate-cursor-ripple"
        />
      ))}
    </div>
  );
}
