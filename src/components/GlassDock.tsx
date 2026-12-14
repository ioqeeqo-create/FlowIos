import { BlurView } from '@react-native-community/blur';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDotifyUI } from '../constants/dotifyTheme';

const R = 28;

type Props = {
  children: React.ReactNode;
};

/**
 * Двухэтажный плавающий док-бар в стиле Dotify:
 * верхний слой — мини-плеер, нижний — капсула навигации.
 */
export function GlassDock({ children }: Props) {
  const insets = useSafeAreaInsets();
  const { palette, glassBlur, glassAlpha } = useDotifyUI();
  const bottom = Math.max(insets.bottom, 10);

  const tintColor = palette.isLight
    ? `rgba(255, 255, 255, ${Math.min(0.92, glassAlpha + 0.25)})`
    : `rgba(10, 10, 18, ${glassAlpha})`;

  if (Platform.OS === 'ios') {
    return (
      <View style={[styles.iosWrap, { marginBottom: bottom - 2 }]}>
        <View style={styles.iosShadow}>
          <View style={styles.iosClip}>
            {glassBlur > 0 ? (
              <BlurView
                style={StyleSheet.absoluteFill}
                blurType={palette.isLight ? 'light' : 'thinMaterialDark'}
                blurAmount={glassBlur}
                reducedTransparencyFallbackColor={palette.surface}
              />
            ) : null}
            <View
              style={[StyleSheet.absoluteFill, { backgroundColor: tintColor }]}
              pointerEvents="none"
            />
            <View
              style={[
                styles.hairline,
                { borderColor: palette.border },
              ]}
              pointerEvents="none"
            />
            <View style={styles.children}>{children}</View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.androidRoot,
        {
          paddingBottom: bottom,
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
        },
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  iosWrap: {
    marginHorizontal: 12,
    backgroundColor: 'transparent',
  },
  iosShadow: {
    borderRadius: R,
    backgroundColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.42,
    shadowRadius: 20,
  },
  iosClip: {
    borderRadius: R,
    overflow: 'hidden',
  },
  hairline: {
    ...StyleSheet.absoluteFill,
    borderRadius: R,
    borderWidth: StyleSheet.hairlineWidth,
  },
  children: {
    borderRadius: R,
    overflow: 'hidden',
  },
  androidRoot: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
