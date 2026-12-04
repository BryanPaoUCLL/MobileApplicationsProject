import { createContext, useContext, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '../../theme/theme';
import { horizontalSwipeStyle, useHorizontalSwipe } from '../useHorizontalSwipe';

interface ScreenProps {
  children: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  scrollable?: boolean;
  keyboardShouldPersistTaps?: 'handled';
}

type SwipeHandler = (() => void) | null;
const EdgeSwipeContext = createContext<Dispatch<SetStateAction<SwipeHandler>> | null>(null);
const EDGE_WIDTH = 72;

export function useScreenEdgeSwipe(onSwipe: () => void, enabled: boolean) {
  const setHandler = useContext(EdgeSwipeContext);

  useEffect(() => {
    if (!setHandler || !enabled) return;
    setHandler(() => onSwipe);
    return () => {
      setHandler(null);
    };
  }, [enabled, onSwipe, setHandler]);
}

export function Screen({ children, padding = 'md', scrollable = true, keyboardShouldPersistTaps }: ScreenProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [edgeSwipeHandler, setEdgeSwipeHandler] = useState<SwipeHandler>(null);
  const swipeHandlers = useHorizontalSwipe(edgeSwipeHandler, 'right', EDGE_WIDTH);
  const swipeStyle = edgeSwipeHandler ? horizontalSwipeStyle : undefined;
  const paddingValue = paddingValues[padding];
  const safeAreaStyle = {
    paddingTop: paddingValue + insets.top,
    paddingBottom: paddingValue + insets.bottom,
  };

  // Observe touch events without taking the responder from scroll views or controls.
  return (
    <EdgeSwipeContext.Provider value={setEdgeSwipeHandler}>
      <View
        {...swipeHandlers}
        style={[
          styles.container,
          swipeStyle,
          { backgroundColor: colors.background },
          !scrollable && [styles[padding], safeAreaStyle],
        ]}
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
