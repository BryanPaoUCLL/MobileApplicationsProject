import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../state/useAuthStore';
import { useThemeColors } from '../theme/theme';
import { useScreenEdgeSwipe, useScreenOverlay } from './primitives/Screen';
import { Text } from './primitives/Text';
import { horizontalSwipeStyle, useHorizontalSwipe } from './useHorizontalSwipe';

interface AppHeaderProps {
  authenticated?: boolean;
}

type MenuPhase = 'closed' | 'openingDrag' | 'open' | 'closing';
const SWIPE_PRESS_DELAY = 350;

export function AppHeader({ authenticated = false }: AppHeaderProps) {
  const colors = useThemeColors();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const logout = useAuthStore((state) => state.logout);
  const [menuPhase, setMenuPhase] = useState<MenuPhase>('closed');
  const [progress] = useState(() => new Animated.Value(0));
  const suppressMenuPressUntil = useRef(0);
  const isMobile = width < 700;
  const panelWidth = Math.min(width * 0.82, 320);
  const openDistance = Math.min(panelWidth * 0.18, 44);
  const closeDistance = Math.min(panelWidth * 0.28, 80);
  const shadeOpacity = useMemo(() => progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.48],
  }), [progress]);
  const panelOffset = useMemo(() => progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-panelWidth, 0],
  }), [panelWidth, progress]);

  const settleMenu = useCallback((open: boolean) => {
    setMenuPhase(open ? 'open' : 'closing');
    Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: 230,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (finished && !open) setMenuPhase('closed');
    });
  }, [progress]);

  const openMenu = () => {
    suppressMenuPressUntil.current = 0;
    settleMenu(true);
  };
  const closeMenu = useCallback(() => settleMenu(false), [settleMenu]);
  const resetMenu = useCallback(() => {
    progress.setValue(0);
    setMenuPhase('closed');
  }, [progress]);

  const openingSwipe = useMemo(() => ({
    onDrag: (distance: number) => {
      progress.setValue(Math.min(distance / panelWidth, 1));
      setMenuPhase('openingDrag');
    },
    onRelease: (distance: number) => settleMenu(distance >= openDistance),
    onCancel: closeMenu,
  }), [closeMenu, openDistance, panelWidth, progress, settleMenu]);
  useScreenEdgeSwipe(isMobile && (menuPhase === 'closed' || menuPhase === 'openingDrag') ? openingSwipe : null);

  const finishDismissSwipe = (open: boolean) => {
    // The release can still dispatch a press after the touch gesture has ended.
    suppressMenuPressUntil.current = Date.now() + SWIPE_PRESS_DELAY;
    settleMenu(open);
  };
  const dismissSwipe = useHorizontalSwipe(menuPhase === 'open' ? {
    onDrag: (distance) => {
      suppressMenuPressUntil.current = Infinity;
      progress.setValue(Math.max(0, 1 - distance / panelWidth));
    },
    onRelease: (distance) => finishDismissSwipe(distance < closeDistance),
    onCancel: () => finishDismissSwipe(true),
  } : null, 'left');

  const menuIsModal = isMobile && (menuPhase === 'open' || menuPhase === 'closing');
  useEffect(() => {
    if (!isMobile) resetMenu();
  }, [isMobile, resetMenu]);

  useEffect(() => {
    if (!menuIsModal) return;
    if (Platform.OS === 'web') {
      const handleEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') closeMenu();
      };
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      closeMenu();
      return true;
    });
    return () => subscription.remove();
  }, [closeMenu, menuIsModal]);

  const navigate = (path: '/' | '/login' | '/overview' | '/games' | '/settings') => {
    resetMenu();
    router.navigate(path);
  };

  const handleLogout = async () => {
    resetMenu();
    await logout();
    router.replace('/');
  };

  const menuPress = (action: () => void) => () => {
    if (menuPhase === 'open' && Date.now() >= suppressMenuPressUntil.current) action();
  };

  const menu = isMobile && menuPhase !== 'closed' ? {
    modal: menuIsModal,
    content: (
      <View
        {...dismissSwipe}
        onTouchStart={(event) => {
          if (event.nativeEvent.touches.length === 1) suppressMenuPressUntil.current = 0;
          dismissSwipe?.onTouchStart(event);
        }}
        accessibilityViewIsModal={menuIsModal}
        accessibilityElementsHidden={!menuIsModal}
        importantForAccessibility={menuIsModal ? 'auto' : 'no-hide-descendants'}
        aria-hidden={!menuIsModal}
        aria-modal={menuIsModal}
        role="dialog"
        accessibilityLabel={t('navigation.menu')}
        pointerEvents={menuIsModal ? 'auto' : 'none'}
        style={[styles.menuOverlay, horizontalSwipeStyle]}
      >
        <Animated.View
          style={[styles.menuShade, { opacity: shadeOpacity }]}
        >
          <Pressable
            accessibilityLabel={t('navigation.closeMenu')}
            accessibilityRole="button"
            onPress={menuPress(closeMenu)}
            style={styles.menuBackdrop}
          />
        </Animated.View>
        <Animated.View
          testID="mobile-menu-panel"
          style={[
            styles.menuPanel,
            {
              backgroundColor: colors.background,
              width: panelWidth,
              transform: [{ translateX: panelOffset }],
            },
          ]}
        >
          <SafeAreaView style={styles.menuContent}>
            <View style={[styles.menuHeader, { borderColor: colors.border }]}>
              <Text size="lg" weight="bold">{t('navigation.menu')}</Text>
              <Pressable
                accessibilityLabel={t('navigation.closeMenu')}
                accessibilityRole="button"
                hitSlop={8}
                onPress={menuPress(closeMenu)}
                style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
              >
                <Ionicons color={colors.text} name="close" size={28} />
              </Pressable>
            </View>
            <View style={styles.menuItems}>
              <MenuItem label={t('navigation.home')} onPress={menuPress(() => navigate('/'))} />
              <MenuItem label={t('navigation.overview')} onPress={menuPress(() => navigate('/overview'))} />
              <MenuItem label={t('navigation.games')} onPress={menuPress(() => navigate('/games'))} />
              <MenuItem label={t('navigation.settings')} onPress={menuPress(() => navigate('/settings'))} />
              {authenticated ? (
                <MenuItem label={t('common.logout')} onPress={menuPress(() => void handleLogout())} />
              ) : (
                <MenuItem label={t('common.login')} onPress={menuPress(() => navigate('/login'))} />
              )}
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    ),
  } : null;
  useScreenOverlay(menu);

  return (
      <View style={[styles.headerBar, { backgroundColor: colors.surface, borderColor: colors.border }]}> 
        <View style={styles.headerContent}>
          <View style={styles.headerLeading}>
            {isMobile && (
              <Pressable
                accessibilityLabel={t('navigation.openMenu')}
                accessibilityRole="button"
                hitSlop={8}
                onPress={openMenu}
                style={({ pressed }) => [
                  styles.menuButton,
                  { backgroundColor: colors.accentSoft },
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.menuLine, { backgroundColor: colors.accentText }]} />
                <View style={[styles.menuLine, { backgroundColor: colors.accentText }]} />
                <View style={[styles.menuLine, { backgroundColor: colors.accentText }]} />
              </Pressable>
            )}

            <Pressable
              accessibilityLabel={t('navigation.home')}
              accessibilityRole="button"
              onPress={() => navigate('/')}
              style={({ pressed }) => [styles.brand, pressed && styles.pressed]}
            >
              <Image
                accessibilityIgnoresInvertColors
                resizeMode="contain"
                source={require('../../assets/favicon.png')}
                style={styles.brandMark}
              />
              <Text size="lg" weight="bold">
                Lavish Gamers
              </Text>
            </Pressable>
          </View>

          {!isMobile &&
            (authenticated ? (
              <View style={styles.desktopNavigation}>
                <Pressable onPress={() => navigate('/')} style={styles.desktopLink}>
                  <Text weight="bold">{t('navigation.home')}</Text>
                </Pressable>
                <Pressable onPress={() => navigate('/overview')} style={styles.desktopLink}>
                  <Text weight="bold">{t('navigation.overview')}</Text>
                </Pressable>
                <Pressable onPress={() => navigate('/games')} style={styles.desktopLink}>
                  <Text weight="bold">{t('navigation.games')}</Text>
                </Pressable>
                <Pressable onPress={() => navigate('/settings')} style={styles.desktopLink}>
                  <Text weight="bold">{t('navigation.settings')}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handleLogout()}
                  style={({ pressed }) => [
                    styles.actionButton,
                    { backgroundColor: colors.accentSoft },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text color={colors.accentText} weight="bold">
                    {t('common.logout')}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.desktopNavigation}>
                <Pressable onPress={() => navigate('/')} style={styles.desktopLink}>
                  <Text weight="bold">{t('navigation.home')}</Text>
                </Pressable>
                <Pressable onPress={() => navigate('/overview')} style={styles.desktopLink}>
                  <Text weight="bold">{t('navigation.overview')}</Text>
                </Pressable>
                <Pressable onPress={() => navigate('/games')} style={styles.desktopLink}>
                  <Text weight="bold">{t('navigation.games')}</Text>
                </Pressable>
                <Pressable onPress={() => navigate('/settings')} style={styles.desktopLink}>
                  <Text weight="bold">{t('navigation.settings')}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => navigate('/login')}
                  style={({ pressed }) => [
                    styles.actionButton,
                    { backgroundColor: colors.accentSoft },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text color={colors.accentText} weight="bold">
                    {t('common.login')}
                  </Text>
                </Pressable>
              </View>
            ))}
        </View>
      </View>

  );
}

interface MenuItemProps {
  label: string;
  onPress: () => void;
}

function MenuItem({ label, onPress }: MenuItemProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        { borderColor: colors.border },
        pressed && { backgroundColor: colors.surface },
      ]}
    >
      <Text size="lg" weight="bold">
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerBar: {
    width: '100%',
    borderBottomWidth: 1,
  },
  headerContent: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  headerLeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  menuButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 12,
  },
  menuLine: {
    width: 20,
    height: 2,
    borderRadius: 999,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 36,
    height: 36,
  },
  desktopNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  desktopLink: {
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  menuOverlay: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  menuShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
  },
  menuPanel: {
    height: '100%',
  },
  menuContent: {
    flex: 1,
  },
  menuHeader: {
    minHeight: 72,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  menuItems: {
    padding: 16,
    gap: 8,
  },
  menuItem: {
    minHeight: 52,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderRadius: 10,
  },
  menuBackdrop: {
    flex: 1,
  },
  pressed: {
    opacity: 0.75,
  },
});
