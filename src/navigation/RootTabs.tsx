import { BottomTabBar, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import React, { type ComponentProps, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullPlayerModal } from '../components/FullPlayerModal';
import { GlassDock } from '../components/GlassDock';
import { MiniPlayer } from '../components/MiniPlayer';
import { DotifyUIProvider, useDotifyUI } from '../constants/dotifyTheme';
import { HomeScreen } from '../screens/HomeScreen';
import { LibraryScreen } from '../screens/LibraryScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import {
  TabIconHome,
  TabIconLibrary,
  TabIconSearch,
  TabIconSettings,
} from './TabNavIcons';

const Tab = createBottomTabNavigator();
type TabBarComponentProps = ComponentProps<typeof BottomTabBar>;

function tabSlot(focused: boolean, accentSoft: string, node: React.ReactNode) {
  return (
    <View
      style={[
        styles.tabGlyphWrap,
        focused && { backgroundColor: accentSoft },
      ]}>
      {node}
    </View>
  );
}

function TabsInner() {
  const insets = useSafeAreaInsets();
  const { palette } = useDotifyUI();

  const navTheme = useMemo(
    () => ({
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        background: palette.bg,
        card: palette.surface,
        primary: palette.accent,
        text: palette.text,
        border: palette.border,
      },
    }),
    [palette],
  );

  const renderTabBar = (props: BottomTabBarProps) => {
    const barProps = {
      ...props,
      insets: { ...props.insets, bottom: 0 },
      style: [
        (props as TabBarComponentProps).style,
        {
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
          height: Platform.OS === 'ios' ? 54 : 58 + insets.bottom,
          paddingBottom: Platform.OS === 'ios' ? 6 : Math.max(insets.bottom, 8),
          paddingTop: 4,
        },
      ],
    } satisfies TabBarComponentProps;

    return (
      <GlassDock>
        <MiniPlayer />
        <BottomTabBar {...barProps} />
      </GlassDock>
    );
  };

  return (
    <>
      <NavigationContainer theme={navTheme}>
        <Tab.Navigator
          tabBar={renderTabBar}
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
              backgroundColor: 'transparent',
              borderTopWidth: 0,
              elevation: 0,
            },
            tabBarActiveTintColor: palette.accent,
            tabBarInactiveTintColor: palette.textMuted,
            tabBarLabelStyle: { fontSize: 10.5, fontWeight: '700' },
          }}>
          <Tab.Screen
            name="Wave"
            component={HomeScreen}
            options={{
              tabBarLabel: 'Главная',
              tabBarIcon: ({ color, focused }) =>
                tabSlot(
                  focused,
                  palette.accentSoft,
                  <TabIconHome color={color} focused={focused} />,
                ),
            }}
          />
          <Tab.Screen
            name="Library"
            component={LibraryScreen}
            options={{
              tabBarLabel: 'Медиатека',
              tabBarIcon: ({ color, focused }) =>
                tabSlot(
                  focused,
                  palette.accentSoft,
                  <TabIconLibrary color={color} focused={focused} />,
                ),
            }}
          />
          <Tab.Screen
            name="Search"
            component={SearchScreen}
            options={{
              tabBarLabel: 'Поиск',
              tabBarIcon: ({ color, focused }) =>
                tabSlot(
                  focused,
                  palette.accentSoft,
                  <TabIconSearch color={color} focused={focused} />,
                ),
            }}
          />
          <Tab.Screen
            name="Settings"
            component={SettingsScreen}
            options={{
              tabBarLabel: 'Настройки',
              tabBarIcon: ({ color, focused }) =>
                tabSlot(
                  focused,
                  palette.accentSoft,
                  <TabIconSettings color={color} focused={focused} />,
                ),
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
      <FullPlayerModal />
    </>
  );
}

export function RootTabs() {
  return (
    <DotifyUIProvider>
      <TabsInner />
    </DotifyUIProvider>
  );
}

const styles = StyleSheet.create({
  tabGlyphWrap: {
    width: 34,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
