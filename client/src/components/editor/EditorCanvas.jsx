import { memo, useCallback, useEffect, useRef } from 'react';
import { ElementContent } from '../canvas/CanvasElement.jsx';
import { backgroundStyle } from '../../utils/format.js';

const HANDLES = ['nw', 'ne', 'sw', 'se', 'rot'];
const MIN_SIZE = 20;

const CanvasItem = memo(function CanvasItem({ el, selected, onPointerDown }) {
  return (
    <div
      className={`canvas-element ${selected ? 'selected' : ''}`}
      data-id={el.id}
      data-shape-type={el.shapeType || ''}
      style={{ left: el.x, top: el.y, width: el.width, height: el.height, transform: `rotate(${el.rotation || 0}deg)` }}
      onPointerDown={(e) => onPointerDown(e, el)}
    >
      <ElementContent el={el} fill />
      {selected && HANDLES.map((h) => <div key={h} className={`handle handle-${h}`} data-handle={h}></div>)}
    </div>
  );
});

/** New position/size while a corner handle is dragged by (dx, dy). */
function resize(handle, start, dx, dy) {
  const next = {};
  if (handle === 'se') {
    next.width = Math.max(MIN_SIZE, start.width + dx);
    next.height = Math.max(MIN_SIZE, start.height + dy);
  } else if (handle === 'sw') {
    next.x = start.x + dx;
    next.width = Math.max(MIN_SIZE, start.width - dx);
    next.height = Math.max(MIN_SIZE, start.height + dy);
  } else if (handle === 'ne') {
    next.y = start.y + dy;
    next.width = Math.max(MIN_SIZE, start.width + dx);
    next.height = Math.max(MIN_SIZE, start.height - dy);
  } else if (handle === 'nw') {
    next.x = start.x + dx;
    next.y = start.y + dy;
    next.width = Math.max(MIN_SIZE, start.width - dx);
    next.height = Math.max(MIN_SIZE, start.height - dy);
  }
  return next;
}

/*
 * The 500x700 design surface. Elements are moved, resized and rotated with pointer events
 * (React SyntheticEvents on the element, then window listeners while the pointer is held).
 * Every pointermove updates state without an undo step; pointerup records one.
 */
export default function EditorCanvas({ editor, turnCount, onOpenPreview }) {
  const { doc, selectedId, setSelectedId, zoom, updateElement, record } = editor;
  const cleanupDragRef = useRef(null);

  useEffect(() => () => cleanupDragRef.current?.(), []);

  const startPointer = useCallback(
    (event, el) => {
      event.stopPropagation();
      cleanupDragRef.current?.();
      setSelectedId(el.id);

      const handle = event.target.dataset.handle || null;
      const node = event.currentTarget;
      const start = { x: el.x, y: el.y, width: el.width, height: el.height, clientX: event.clientX, clientY: event.clientY };
      let moved = false;

      const onMove = (moveEvent) => {
        moved = true;
        const dx = (moveEvent.clientX - start.clientX) / zoom;
        const dy = (moveEvent.clientY - start.clientY) / zoom;
        let changes;
        if (handle === 'rot') {
          const rect = node.getBoundingClientRect();
          const rad = Math.atan2(moveEvent.clientY - (rect.top + rect.height / 2), moveEvent.clientX - (rect.left + rect.width / 2));
          let deg = Math.round(rad * (180 / Math.PI)) + 90;
          if (deg < 0) deg += 360;
          changes = { rotation: deg };
        } else if (handle) {
          changes = resize(handle, start, dx, dy);
        } else {
          changes = { x: start.x + dx, y: start.y + dy };
        }
        updateElement(el.id, changes, { record: false });
      };

      const cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        if (cleanupDragRef.current === cleanup) cleanupDragRef.current = null;
      };

      const onUp = () => {
        if (moved) record();
        cleanup();
      };

      cleanupDragRef.current = cleanup;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [zoom, setSelectedId, updateElement, record]
  );

  return (
    <div className="canvas-viewport" id="canvas-viewport">
      {/* key: changing it remounts the wrapper, which replays the page-turn animation */}
      <div
        key={turnCount}
        className={`design-canvas-wrapper ${turnCount > 0 ? 'surface-turn' : ''}`}
        id="design-canvas-wrapper"
        style={{ transform: `scale(${zoom})` }}
      >
        <div
          className="design-canvas"
          id="design-canvas"
          style={backgroundStyle(doc.bg)}
          onPointerDown={(e) => e.target === e.currentTarget && setSelectedId(null)}
          onClick={(e) => e.target === e.currentTarget && onOpenPreview()}
        >
          {doc.elements.map((el) => (
            <CanvasItem key={el.id} el={el} selected={el.id === selectedId} onPointerDown={startPointer} />
          ))}
        </div>
      </div>
    </div>
  );
}
