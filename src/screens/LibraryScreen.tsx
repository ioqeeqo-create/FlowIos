import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gatewayResolve, type MusicTokens } from '../api/flowGateway';
import { SolarHeartIcon, SolarPlayIcon } from '../components/DotifyIcons';
import { useDotifyUI } from '../constants/dotifyTheme';
import { fontFamilyForId } from '../constants/fontChoices';
import { useFlowSettings } from '../context/FlowSettingsContext';
import { usePlayback } from '../context/PlaybackContext';
import type { FlowTrack } from '../types/flowTrack';

type LibTab = 'all' | 'playlists' | 'albums' | 'import';
type SortMode = 'recent' | 'title';

const ORBIT_SERVICES = [
  { id: 'yandex', label: 'Яндекс', color: '#facc15', angleDeg: -90 },
  { id: 'vk', label: 'VK', color: '#3b82f6', angleDeg: -18 },
  { id: 'soundcloud', label: 'SC', color: '#f97316', angleDeg: 54 },
  { id: 'spotify', label: 'Spotify', color: '#22c55e', angleDeg: 126 },
  { id: 'youtube', label: 'Файлы', color: '#a855f7', angleDeg: 198 },
] as const;

export function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const s = useFlowSettings();
  const { playTrack } = usePlayback();
  const { palette, fontScale, likedTracks, toggleLike, setPlayerOpen } = useDotifyUI();
  const titleFont = fontFamilyForId(s.fontId);

  const [tab, setTab] = useState<LibTab>('all');
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  const [sourceFilter, setSourceFilter] = useState<string>('all');

  const tokens: MusicTokens = {
    spotifyToken: s.spotifyToken,
    yandexToken: s.yandexToken,
    vkToken: s.vkToken,
    soundcloudClientId: s.soundcloudClientId,
  };

  const filteredTracks = useMemo(() => {
    const base =
      sourceFilter === 'all'
        ? likedTracks
        : likedTracks.filter(t => t.source.toLowerCase() === sourceFilter);
    if (sortMode === 'title') {
      return [...base].sort((a, b) => a.title.localeCompare(b.title));
    }
    return base;
  }, [likedTracks, sortMode, sourceFilter]);

  const playFromLib = async (track: FlowTrack) => {
    if (!s.gatewayBase.trim() || !s.gatewaySecret.trim()) {
      Alert.alert('Шлюз', 'Укажите URL и секрет шлюза в Настройках.');
      return;
    }
    try {
      const r = await gatewayResolve(s.gatewayBase, s.gatewaySecret, track, tokens);
      if (!r.ok || !r.url) {
        Alert.alert('Поток', r.error || 'Не удалось получить поток');
        return;
      }
      playTrack(track, r.url);
      setPlayerOpen(true);
    } catch (e: unknown) {
      Alert.alert('Ошибка', e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: palette.bg }]}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingHorizontal: 18,
        paddingBottom: 150,
      }}
      showsVerticalScrollIndicator={false}>
      <Text
        style={[
          styles.title,
          { color: palette.text, fontSize: Math.round(28 * fontScale) },
          titleFont ? { fontFamily: titleFont } : null,
        ]}>
        Медиатека
      </Text>

      {/* Крупные переключатели вкладок */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}>
        {(
          [
            { id: 'all', label: 'Все' },
            { id: 'playlists', label: 'Плейлисты' },
            { id: 'albums', label: 'Альбомы' },
            { id: 'import', label: 'Импорт' },
          ] as const
        ).map(item => {
          const active = tab === item.id;
          return (
            <Pressable
              key={item.id}
              style={[
                styles.bigTab,
                {
                  backgroundColor: active ? palette.accent : palette.surface,
                  borderColor: active ? palette.accent : palette.border,
                },
              ]}
              onPress={() => setTab(item.id)}>
              <Text
                style={[
                  styles.bigTabTxt,
                  { color: active ? '#0a0a12' : palette.text },
                ]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {tab === 'import' ? (
        <View
          style={[
            styles.importCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <Text
            style={[
              styles.importTitle,
              { color: palette.text, fontSize: Math.round(18 * fontScale) },
              titleFont ? { fontFamily: titleFont } : null,
            ]}>
            Импорт из сервисов
          </Text>
          <Text style={[styles.importSub, { color: palette.textMuted }]}>
            Нажмите на источник на орбите, чтобы перейти к поиску или настройке токена
          </Text>

          {/* Радиальная орбита иконок сервисов вокруг figure.png */}
          <View style={styles.orbitStage}>
            <View style={[styles.orbitRing, { borderColor: palette.border }]} />
            <Image
              source={require('../../assets/dotify/figure.png')}
              style={styles.centerFigure}
            />
            {ORBIT_SERVICES.map(svc => {
              const rad = (svc.angleDeg * Math.PI) / 180;
              const radius = 92;
              const x = Math.cos(rad) * radius;
              const y = Math.sin(rad) * radius;
              return (
                <Pressable
                  key={svc.id}
                  style={[
                    styles.orbitNode,
                    {
                      backgroundColor: palette.surfaceAlt,
                      borderColor: svc.color,
                      transform: [{ translateX: x }, { translateY: y }],
                    },
                  ]}
                  onPress={() => navigation.navigate('Search')}>
                  <Text style={[styles.orbitNodeTxt, { color: svc.color }]}>
                    {svc.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            style={[styles.importBtn, { backgroundColor: palette.accent }]}
            onPress={() => navigation.navigate('Settings')}>
            <Text style={styles.importBtnTxt}>Настроить токены и шлюз</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {/* Кнопки фильтра / сортировки */}
          <View style={styles.filterRow}>
            <Pressable
              style={[
                styles.filterPill,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
              onPress={() => setSortMode(m => (m === 'recent' ? 'title' : 'recent'))}>
              <Text style={[styles.filterTxt, { color: palette.text }]}>
                Сортировка: {sortMode === 'recent' ? 'Недавние' : 'А–Я'}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.filterPill,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
              onPress={() =>
                setSourceFilter(f => (f === 'all' ? 'yandex' : f === 'yandex' ? 'vk' : 'all'))
              }>
              <Text style={[styles.filterTxt, { color: palette.text }]}>
                Источник: {sourceFilter === 'all' ? 'Все' : sourceFilter.toUpperCase()}
              </Text>
            </Pressable>
          </View>

          {tab === 'playlists' ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}>
              <Text style={[styles.emptyTitle, { color: palette.text }]}>
                Избранные треки ({likedTracks.length})
              </Text>
              <Text style={[styles.emptySub, { color: palette.textMuted }]}>
                Лайкайте треки в поиске или в полноэкранном плеере — они сразу появятся здесь.
              </Text>
            </View>
          ) : null}

          {filteredTracks.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}>
              <Text style={[styles.emptyTitle, { color: palette.text }]}>Пока пусто</Text>
              <Text style={[styles.emptySub, { color: palette.textMuted }]}>
                Найдите треки во вкладке «Поиск» и нажмите ♥, чтобы сохранить их в медиатеку.
              </Text>
            </View>
          ) : (
            filteredTracks.map(item => (
              <Pressable
                key={`${item.source}:${item.id}`}
                style={[
                  styles.trackRow,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
                onPress={() => void playFromLib(item)}>
                {item.cover ? (
                  <Image source={{ uri: item.cover }} style={styles.cover} />
                ) : (
                  <View style={[styles.cover, { backgroundColor: palette.surfaceAlt }]}>
                    <SolarPlayIcon color={palette.accent} size={16} />
                  </View>
                )}
                <View style={styles.trackMeta}>
                  <Text style={[styles.trackTitle, { color: palette.text }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={[styles.trackArt, { color: palette.textMuted }]} numberOfLines={1}>
                    {item.artist} · {item.source}
                  </Text>
                </View>
                <Pressable onPress={() => toggleLike(item)} hitSlop={8}>
                  <SolarHeartIcon color={palette.accent} size={20} filled />
                </Pressable>
              </Pressable>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  title: { fontWeight: '800', marginBottom: 14 },
  tabsRow: { gap: 8, paddingBottom: 14 },
  bigTab: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  bigTabTxt: { fontSize: 14, fontWeight: '700' },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterTxt: { fontSize: 12, fontWeight: '600' },
  emptyCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  emptySub: { fontSize: 13, lineHeight: 19 },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  cover: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackMeta: { flex: 1 },
  trackTitle: { fontSize: 14, fontWeight: '700' },
  trackArt: { fontSize: 12, marginTop: 2 },
  importCard: {
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    alignItems: 'center',
  },
  importTitle: { fontWeight: '800' },
  importSub: { fontSize: 12, textAlign: 'center', marginTop: 6, marginBottom: 14 },
  orbitStage: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  orbitRing: {
    position: 'absolute',
    width: 184,
    height: 184,
    borderRadius: 92,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  centerFigure: {
    width: 82,
    height: 82,
    borderRadius: 41,
    resizeMode: 'contain',
  },
  orbitNode: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  orbitNodeTxt: { fontSize: 11, fontWeight: '800' },
  importBtn: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
  },
  importBtnTxt: { color: '#0a0a12', fontSize: 13, fontWeight: '800' },
});
