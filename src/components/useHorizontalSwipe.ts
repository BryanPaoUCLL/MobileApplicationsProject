import { useRef } from 'react';
import { Platform, type GestureResponderEvent, type ViewStyle } from 'react-native';

const SWIPE_DISTANCE = 44;
const HORIZONTAL_RATIO = 1.25;

// Keep vertical scrolling and pinch zoom available on touch browsers.
export const horizontalSwipeStyle: ViewStyle | undefined = Platform.OS === 'web'
  ? ({ touchAction: 'pan-y pinch-zoom' } as ViewStyle)
  : undefined;

export function useHorizontalSwipe(
  onSwipe: (() => void) | null,
  direction: 'left' | 'right',
  startWithin?: number,
) {
  const start = useRef<{ x: number; y: number; id: string } | null>(null);

  function reset() {
    start.current = null;
  }

  function track(touch: GestureResponderEvent['nativeEvent']) {
    const origin = start.current;
    if (!origin || touch.identifier !== origin.id) return;

    const horizontal = (touch.pageX - origin.x) * (direction === 'right' ? 1 : -1);
    const vertical = Math.abs(touch.pageY - origin.y);
    if (horizontal < -16 || (vertical > 24 && vertical > horizontal)) {
      reset();
    } else if (horizontal >= SWIPE_DISTANCE && horizontal >= vertical * HORIZONTAL_RATIO) {
      reset();
      onSwipe?.();
    }
  }

  if (!onSwipe) return undefined;

  return {
    onTouchStart({ nativeEvent }: GestureResponderEvent) {
      const touch = nativeEvent.touches[0];
      start.current = nativeEvent.touches.length === 1 && (startWithin === undefined || touch.pageX <= startWithin)
        ? { x: touch.pageX, y: touch.pageY, id: touch.identifier }
        : null;
    },
    onTouchMove({ nativeEvent }: GestureResponderEvent) {
      if (nativeEvent.touches.length === 1) track(nativeEvent.touches[0]);
      else reset();
    },
    onTouchEnd({ nativeEvent }: GestureResponderEvent) {
      const touch = nativeEvent.changedTouches[0];
      if (nativeEvent.touches.length === 0 && touch) track(touch);
      reset();
    },
    onTouchCancel: reset,
  };
}
