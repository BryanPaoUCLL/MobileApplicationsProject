import { createContext, useContext, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Platform, ScrollView, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '../../theme/theme';
import { horizontalSwipeStyle, useHorizontalSwipe, type HorizontalSwipe } from '../useHorizontalSwipe';

interface ScreenProps {
  children: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  scrollable?: boolean;
  keyboardShouldPersistTaps?: 'handled';
}

type ScreenOverlay = { content: ReactNode; modal: boolean };
type StateSetter<T> = Dispatch<SetStateAction<T | null>>;
const EdgeSwipeContext = createContext<StateSetter<HorizontalSwipe> | null>(null);
const ScreenOverlayContext = createContext<StateSetter<ScreenOverlay> | null>(null);
const EDGE_WIDTH = 72;

export function useScreenEdgeSwipe(gesture: HorizontalSwipe | null) {
  const setHandler = useContext(EdgeSwipeContext);

  useEffect(() => {
    if (!setHandler || !gesture) return;
    setHandler(gesture);
    return () => {
      setHandler(null);
    };
  }, [gesture, setHandler]);
}

export function useScreenOverlay(overlay: ScreenOverlay | null) {
  const setOverlay = useContext(ScreenOverlayContext);

  useEffect(() => {
    setOverlay?.(overlay);
  }, [overlay, setOverlay]);

  useEffect(() => () => setOverlay?.(null), [setOverlay]);
}

export function Screen({ children, padding = 'md', scrollable = true, keyboardShouldPersistTaps }: ScreenProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [edgeSwipeHandler, setEdgeSwipeHandler] = useState<HorizontalSwipe | null>(null);
  const [overlay, setOverlay] = useState<ScreenOverlay | null>(null);
  const contentRef = useRef<View>(null);
  const isModal = overlay?.modal ?? false;
  const swipeHandlers = useHorizontalSwipe(edgeSwipeHandler, 'right', EDGE_WIDTH);
  const swipeStyle = edgeSwipeHandler ? horizontalSwipeStyle : undefined;
  const paddingValue = paddingValues[padding];
  const safeAreaStyle = {
    paddingTop: paddingValue + insets.top,
    paddingBottom: paddingValue + insets.bottom,
  };

  useEffect(() => {
    // On web, keep focus and clicks out of the page while the menu is modal.
    const element = contentRef.current as unknown as HTMLElement | null;
    if (Platform.OS === 'web' && element) element.inert = isModal;
  }, [isModal]);

  return (
    <EdgeSwipeContext.Provider value={setEdgeSwipeHandler}>
      <ScreenOverlayContext.Provider value={setOverlay}>
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          <View
            ref={contentRef}
            accessibilityElementsHidden={isModal}
            importantForAccessibility={isModal ? 'no-hide-descendants' : 'auto'}
            {...swipeHandlers}
            style={[styles.container, swipeStyle, !scrollable && [styles[padding], safeAreaStyle]]}
          >
            {scrollable ? (
              <ScrollView
                keyboardShouldPersistTaps={keyboardShouldPersistTaps}
                style={[styles.scroll, swipeStyle]}
                contentContainerStyle={[styles.content, styles[padding], safeAreaStyle]}
              >
                {children}
              </ScrollView>
            ) : children}
          </View>
          {/* Keep the drawer above the scroll view without interrupting an active edge swipe. */}
          {overlay?.content}
        </View>
      </ScreenOverlayContext.Provider>
    </EdgeSwipeContext.Provider>
  );
}

const paddingValues = {
  none: 0,
  sm: 8,
  md: 16,
  lg: 24,
} as const;

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: { flex: 1 },
  content: { flexGrow: 1 },
  none: {},
  sm: { padding: 8 },
  md: { padding: 16 },
  lg: { padding: 24 },
});
