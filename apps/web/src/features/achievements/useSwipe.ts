// Drag a card sideways (spec, section 3). Past 90 px left: next; past 90 px right: previous;
// anything less springs back. Taps on buttons inside the card never start a drag.
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';

const THRESHOLD = 90;
export const EASE = 'transform .28s cubic-bezier(.2,.8,.2,1)';

// true when the person has asked their system for less motion.
export function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setReduced(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

export function useSwipe(onNext: () => void, onPrev: () => void) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);
  const reduced = useReducedMotion();

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return; // left button, touch or pen only
    if ((e.target as HTMLElement).closest('button, a, input, textarea')) return; // let reaction taps through
    e.currentTarget.setPointerCapture(e.pointerId);
    startX.current = e.clientX;
    setDragging(true);
    setDx(0);
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (dragging) setDx(e.clientX - startX.current);
  };

  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (dx < -THRESHOLD) onNext();
    else if (dx > THRESHOLD) onPrev();
    setDx(0);
  };

  const style: CSSProperties = {
    transform: `translateX(${dx}px) rotate(${dx / 22}deg)`,
    transition: dragging || reduced ? 'none' : EASE,
    touchAction: 'pan-y',
    cursor: dragging ? 'grabbing' : 'grab',
  };

  return {
    style,
    reduced,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
