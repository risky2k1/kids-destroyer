'use client';

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { boxString, clientToSvg, panBy, unitsPerPx, zoomAt, type Box } from '../lib/panzoom';

const DRAG_PX = 4; // movement before a press counts as a drag, not a click
const STEP = 1.5; // +/- button factor

/**
 * Pan/zoom an SVG by rewriting its viewBox: wheel zooms at the cursor, drag pans,
 * two fingers pinch. `base` is the starting view, `bounds` how far it may go.
 */
export function usePanZoom({
  base,
  bounds,
  minW,
  enabled,
  onDragStart,
}: {
  base: Box;
  bounds: Box;
  minW: number;
  enabled: boolean;
  onDragStart?: () => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const baseKey = boxString(base);
  const [state, setState] = useState<{ key: string; view: Box | null }>({
    key: baseKey,
    view: null,
  });
  // A new starting view (other trip, other zoom target) drops the user's pan/zoom.
  if (state.key !== baseKey) setState({ key: baseKey, view: null });
  const view = (state.key === baseKey && state.view) || base;

  const live = useRef({ view, bounds, minW, onDragStart });
  useEffect(() => {
    live.current = { view, bounds, minW, onDragStart };
  });
  const apply = (next: Box) => {
    live.current.view = next; // events can arrive faster than renders
    setState({ key: baseKey, view: next });
  };

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(svg);
    return () => ro.disconnect();
  }, []);

  // React's onWheel is passive, so it can't stop the page from scrolling.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !enabled) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const { view: v, bounds: b, minW: m } = live.current;
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const at = clientToSvg(v, svg.getBoundingClientRect(), e.clientX, e.clientY);
      apply(zoomAt(v, Math.exp(dy * 0.0015), at, b, m));
    };
    svg.addEventListener('wheel', wheel, { passive: false });
    return () => svg.removeEventListener('wheel', wheel);
    // apply only closes over baseKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, baseKey]);

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const press = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      press.current = { x: e.clientX, y: e.clientY };
      dragged.current = false;
    }
  };

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const ps = pointers.current;
    const prev = ps.get(e.pointerId);
    if (!prev) return;
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const { view: v, bounds: b, minW: m } = live.current;

    if (ps.size >= 2) {
      const [a, c] = [...ps.values()];
      const other = a === prev ? c : a;
      const cur = { x: e.clientX, y: e.clientY };
      const d0 = Math.hypot(prev.x - other.x, prev.y - other.y);
      const d1 = Math.hypot(cur.x - other.x, cur.y - other.y);
      ps.set(e.pointerId, cur);
      if (!dragged.current) {
        dragged.current = true;
        live.current.onDragStart?.();
      }
      if (d0 && d1) {
        const mid = clientToSvg(v, rect, (cur.x + other.x) / 2, (cur.y + other.y) / 2);
        apply(zoomAt(v, d0 / d1, mid, b, m));
      }
      return;
    }

    const start = press.current;
    if (!dragged.current) {
      if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) < DRAG_PX) return;
      dragged.current = true;
      svg.setPointerCapture(e.pointerId);
      live.current.onDragStart?.();
    }
    const k = unitsPerPx(v, rect.width, rect.height);
    ps.set(e.pointerId, { x: e.clientX, y: e.clientY });
    apply(panBy(v, -(e.clientX - prev.x) * k, -(e.clientY - prev.y) * k, b));
  };

  const onPointerUp = (e: PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) press.current = null;
  };

  // A drag ends with a click on whatever is under the pointer; swallow it.
  const onClickCapture = (e: MouseEvent) => {
    if (!dragged.current) return;
    dragged.current = false;
    e.stopPropagation();
    e.preventDefault();
  };

  const zoomBy = (factor: number) => {
    const v = live.current.view;
    apply(zoomAt(v, factor, [v.x + v.w / 2, v.y + v.h / 2], bounds, minW));
  };

  return {
    svgRef,
    viewBox: boxString(view),
    /** SVG units per screen pixel (falls back to a 1000-px-wide guess before layout). */
    px: size && size.w && size.h ? unitsPerPx(view, size.w, size.h) : view.w / 1000,
    zoomed: state.key === baseKey && state.view !== null,
    isDragging: () => dragged.current && pointers.current.size > 0,
    handlers: enabled
      ? {
          onPointerDown,
          onPointerMove,
          onPointerUp,
          onPointerCancel: onPointerUp,
          onClickCapture,
          style: { touchAction: 'none' as const },
        }
      : {},
    zoomIn: () => zoomBy(1 / STEP),
    zoomOut: () => zoomBy(STEP),
    reset: () => setState({ key: baseKey, view: null }),
  };
}
