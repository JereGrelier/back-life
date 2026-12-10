import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import {
  IDENTITY_VIEWPORT,
  VIEWPORT_ZOOM_FACTOR,
  panBy,
  viewportCss,
  zoomAt,
  type ViewportTransform,
} from "./viewportTransform";

interface SettlementViewportProps {
  readonly svg: string;
  /** Reset pan/zoom when this key changes (e.g. burg id). */
  readonly resetKey: string;
}

export function SettlementViewport({ svg, resetKey }: SettlementViewportProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState<ViewportTransform>(IDENTITY_VIEWPORT);
  const dragRef = useRef<{ pointerId: number; lastX: number; lastY: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    setTransform(IDENTITY_VIEWPORT);
    dragRef.current = null;
    setDragging(false);
  }, [resetKey, svg]);

  // Native non-passive wheel — React's onWheel is passive and cannot preventDefault.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const rect = frame.getBoundingClientRect();
      const mx = event.clientX - rect.left;
      const my = event.clientY - rect.top;
      const factor = event.deltaY < 0 ? VIEWPORT_ZOOM_FACTOR : 1 / VIEWPORT_ZOOM_FACTOR;
      setTransform((prev) => zoomAt(prev, mx, my, factor));
    };
    frame.addEventListener("wheel", onWheel, { passive: false });
    return () => frame.removeEventListener("wheel", onWheel);
  }, []);

  const onPointerDown = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
    };
    setDragging(true);
  }, []);

  const onPointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    setTransform((prev) => panBy(prev, dx, dy));
  }, []);

  const endDrag = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const onDoubleClick = useCallback(() => {
    setTransform(IDENTITY_VIEWPORT);
  }, []);

  const onResetClick = useCallback(() => {
    setTransform(IDENTITY_VIEWPORT);
  }, []);

  return (
    <div className="burg-settlement-viewport">
      <div
        ref={frameRef}
        className={`burg-settlement-preview${dragging ? " is-dragging" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={onDoubleClick}
        role="img"
        aria-label="Plan de ville — molette pour zoomer, glisser pour déplacer, double-clic pour réinitialiser"
      >
        <div
          className="burg-settlement-stage"
          style={{ transform: viewportCss(transform) }}
          // SettleMaker SVG is generated locally; not user HTML.
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
      <div className="burg-settlement-toolbar">
        <span className="meta">Molette · glisser · double-clic</span>
        <button type="button" className="burg-settlement-reset" onClick={onResetClick}>
          Recadrer
        </button>
      </div>
    </div>
  );
}
