import { useRef } from 'react';
import { Platform, type GestureResponderEvent, type ViewStyle } from 'react-native';

const DRAG_SLOP = 10;
const HORIZONTAL_RATIO = 1.25;

export interface HorizontalSwipe {
  onDrag: (distance: number) => void;
  onRelease: (distance: number) => void;
  onCancel: () => void;
}

// Keep vertical scrolling and pinch zoom available on touch browsers.
export const horizontalSwipeStyle: ViewStyle | undefined = Platform.OS === 'web'
  ? ({ touchAction: 'pan-y pinch-zoom' } as ViewStyle)
  : undefined;

export function useHorizontalSwipe(
  gesture: HorizontalSwipe | null,
  direction: 'left' | 'right',
  startWithin?: number,
) {
  const start = useRef<{ x: number; y: number; id: string; distance: number | null } | null>(null);

  function cancel() {
    const origin = start.current;
    start.current = null;
    if (origin && origin.distance !== null) gesture?.onCancel();
  }

  function settle() {
    const origin = start.current;
    start.current = null;
    // A scroll view or browser can interrupt a drag after it has moved the panel.
    if (origin && origin.distance !== null) gesture?.onRelease(origin.distance);
  }

  if (!gesture) return undefined;

  return {
    onTouchStart({ nativeEvent }: GestureResponderEvent) {
      const touch = nativeEvent.touches[0];
      cancel();
      start.current = nativeEvent.touches.length === 1 && (startWithin === undefined || touch.pageX <= startWithin)
        ? { x: touch.pageX, y: touch.pageY, id: touch.identifier, distance: null }
        : null;
    },
    onTouchMove({ nativeEvent }: GestureResponderEvent) {
      const origin = start.current;
      if (!origin) return;
      const touch = nativeEvent.touches[0];
      if (nativeEvent.touches.length !== 1 || touch.identifier !== origin.id) {
        cancel();
        return;
      }

      const distance = (touch.pageX - origin.x) * (direction === 'right' ? 1 : -1);
      if (origin.distance === null) {
        const vertical = Math.abs(touch.pageY - origin.y);
        if (distance < -DRAG_SLOP || (vertical > DRAG_SLOP && vertical > distance)) {
          cancel();
          return;
        }
        if (distance < DRAG_SLOP || distance < vertical * HORIZONTAL_RATIO) return;
      }
      origin.distance = Math.max(0, distance);
      gesture.onDrag(origin.distance);
    },
    onTouchEnd: settle,
    onTouchCancel: settle,
  };
}
