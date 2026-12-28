import type { ScreenPoint } from '@cottage/art';

export interface PointerHandlers {
  onTap: (point: ScreenPoint) => void;
  /** A mouse moved over the canvas, or left it */
  onHover: (point: ScreenPoint | null) => void;
  /** Gets the point where the pointer went down */
  onDragStart: (start: ScreenPoint, isMouse: boolean) => void;
  onDrag: (point: ScreenPoint, dx: number, dy: number) => void;
  /** `isDropped` is false if the browser took over, for example for a gesture of its own */
  onDragEnd: (isDropped: boolean) => void;
}

/** A finger never stays perfectly still, so a tap may move this many CSS pixels */
const TAP_SLOP = 8;

/** Tells taps and drags apart. Every point is in CSS pixels from the corner of the element. */
export const listenToPointer = (element: HTMLElement, handlers: PointerHandlers): void => {
  const { onTap, onHover, onDragStart, onDrag, onDragEnd } = handlers;
  let pressed: { id: number; start: ScreenPoint; last: ScreenPoint; isDragging: boolean } | null = null;

  const locate = (event: PointerEvent): ScreenPoint => {
    const { left, top } = element.getBoundingClientRect();

    return { x: event.clientX - left, y: event.clientY - top };
  };

  // Stops the browser from scrolling or zooming the page instead
  element.style.touchAction = 'none';

  element.addEventListener('pointerdown', (event) => {
    if (event.isPrimary && event.button === 0) {
      const point = locate(event);

      pressed = { id: event.pointerId, start: point, last: point, isDragging: false };
      element.setPointerCapture(event.pointerId);
    }
  });

  element.addEventListener('pointermove', (event) => {
    const point = locate(event);

    if (event.pointerType === 'mouse' && !pressed) {
      onHover(point);
    }

    if (pressed?.id !== event.pointerId) {
      return;
    }

    if (!pressed.isDragging && Math.hypot(point.x - pressed.start.x, point.y - pressed.start.y) > TAP_SLOP) {
      pressed.isDragging = true;
      onDragStart(pressed.start, event.pointerType === 'mouse');
    }

    if (pressed.isDragging) {
      onDrag(point, point.x - pressed.last.x, point.y - pressed.last.y);
      pressed.last = point;
    }
  });

  element.addEventListener('pointerup', (event) => {
    if (pressed?.id === event.pointerId) {
      const { isDragging } = pressed;

      pressed = null;

      if (isDragging) {
        onDragEnd(true);
      } else {
        onTap(locate(event));
      }
    }
  });

  element.addEventListener('pointercancel', (event) => {
    if (pressed?.id !== event.pointerId) {
      return;
    }

    const { isDragging } = pressed;

    pressed = null;

    if (isDragging) {
      onDragEnd(false);
    }
  });

  element.addEventListener('pointerleave', (event) => {
    // A finger also leaves when it is lifted, but it never hovered
    if (event.pointerType === 'mouse') {
      onHover(null);
    }
  });
};
