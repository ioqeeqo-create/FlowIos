import { useRoute } from '@react-navigation/native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  gatewayResolve,
  gatewaySearch,
  type MusicTokens,
} from '../api/flowGateway';
import { SolarHeartIcon, SolarPlayIcon } from '../components/DotifyIcons';
import { useDotifyUI } from '../constants/dotifyTheme';
import { fontFamilyForId } from '../constants/fontChoices';
import { useFlowSettings } from '../context/FlowSettingsContext';
import { usePlayback } from '../context/PlaybackContext';
import type { FlowTrack, SearchSource } from '../types/flowTrack';

const USE_MOCK_SEARCH = false;

const MOCK_TRACKS: FlowTrack[] = [
  {
    title: 'Mock track',
    artist: 'Flow',
    url: null,
    source: 'audius',
    id: 'mock-1',
    cover: null,
  },
];

const SOURCES: { id: SearchSource; label: string }[] = [
  { id: 'hybrid', label: 'Авто' },
  { id: 'spotify', label: 'Spotify' },
  { id: 'soundcloud', label: 'SC' },
  { id: 'audius', label: 'Audius' },
  { id: 'yandex', label: 'Яндекс' },
  { id: 'vk', label: 'VK' },
  { id: 'youtube', label: 'YT' },
];

export function SearchScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute<any>();
  const s = useFlowSettings();
  const { playTrack } = usePlayback();
  const { palette, fontScale, isLiked, toggleLike, setPlayerOpen } = useDotifyUI();
  const titleFont = fontFamilyForId(s.fontId);

  const [q, setQ] = useState('');
  const [source, setSource] = useState<SearchSource>('hybrid');
  const [tracks, setTracks] = useState<FlowTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  useEffect(() => {
    if (s.hydrated) setSource(s.searchSource);
  }, [s.hydrated, s.searchSource]);

  useEffect(() => {
    const initial = route.params?.initialQuery;
    if (typeof initial === 'string' && initial.trim()) {
      setQ(initial.trim());
    }
  }, [route.params?.initialQuery]);

  const tokens: MusicTokens = useMemo(
    () => ({
      spotifyToken: s.spotifyToken,
      yandexToken: s.yandexToken,
      vkToken: s.vkToken,
      soundcloudClientId: s.soundcloudClientId,
    }),
    [s.spotifyToken, s.yandexToken, s.vkToken, s.soundcloudClientId],
  );

  const gateReason = useMemo(() => {
    if (!s.gatewayBase.trim() || !s.gatewaySecret.trim()) {
      return 'В Настройках укажи URL и секрет шлюза.';
    }
    if (source === 'spotify' && !s.spotifyToken.trim()) {
      return 'Для Spotify введи access token в Настройках.';
    }
    if (source === 'yandex') {
      if (!s.yandexToken.trim()) return 'Введи OAuth Яндекса в Настройках.';
      if (!s.yandexValidated) {
        return 'Сначала «Проверить Яндекс (через шлюз)» в Настройках.';
      }
    }
    if (source === 'vk') {
      if (!s.vkToken.trim()) return 'Введи VK token в Настройках.';
      if (!s.vkValidated) {
        return 'Сначала «Проверить VK (через шлюз)» в Настройках.';
      }
    }
    return null;
  }, [
    s.gatewayBase,
    s.gatewaySecret,
    s.spotifyToken,
    s.vkToken,
    s.vkValidated,
    s.yandexToken,
    s.yandexValidated,
    source,
  ]);

  const onSearch = useCallback(async () => {
    setMsg(null);
    if (gateReason) {
      setMsg(gateReason);
      return;
    }
    const query = q.trim();
    if (!query) {
      setTracks([]);
      return;
    }
    setLoading(true);
    try {
      if (USE_MOCK_SEARCH) {
        setTracks(MOCK_TRACKS);
        setMsg('Mock-данные (USE_MOCK_SEARCH)');
        return;
      }
      const r = await gatewaySearch(
        s.gatewayBase,
        s.gatewaySecret,
        query,
        source,
        tokens,
      );
      setTracks(r.tracks);
      setMsg(
        r.ok
          ? `Найдено: ${r.tracks.length} (${r.mode || source})`
          : r.error || 'Пусто',
      );
    } catch (e: unknown) {
      setTracks([]);
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [gateReason, q, s.gatewayBase, s.gatewaySecret, source, tokens]);

  const onPlay = useCallback(
    async (track: FlowTrack) => {
      setMsg(null);
      const src = String(track.source || '').toLowerCase();
      if (src === 'yandex' && !s.yandexValidated) {
        Alert.alert('', 'Нужен активный токен Яндекса.');
        return;
      }
      if (src === 'vk' && !s.vkValidated) {
        Alert.alert('', 'Нужен активный токен ВКонтакте.');
        return;
      }
      const key = `${track.source}:${track.id}`;
      setResolvingId(key);
      try {
        const r = await gatewayResolve(
          s.gatewayBase,
          s.gatewaySecret,
          track,
          tokens,
        );
        if (!r.ok || !r.url) {
          setMsg(r.error || 'Не удалось получить поток');
          return;
        }
        playTrack(track, r.url);
        setPlayerOpen(true);
        setMsg(`Играет: ${track.title}`);
      } catch (e: unknown) {
        setMsg(e instanceof Error ? e.message : String(e));
      } finally {
        setResolvingId(null);
      }
    },
    [
      playTrack,
      setPlayerOpen,
      s.gatewayBase,
      s.gatewaySecret,
      s.vkValidated,
      s.yandexValidated,
      tokens,
    ],
  );

  return (
    <View style={[styles.root, { backgroundColor: palette.bg, paddingTop: insets.top + 10 }]}>
      <Text
        style={[
          styles.title,
          { color: palette.text, fontSize: Math.round(28 * fontScale) },
          titleFont ? { fontFamily: titleFont } : null,
        ]}>
        Поиск
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.sourcesScroll}
        contentContainerStyle={styles.sourcesRow}>
        {SOURCES.map(item => {
          const active = source === item.id;
          return (
            <Pressable
              key={item.id}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? palette.accent : palette.surface,
                  borderColor: active ? palette.accent : palette.border,
                },
              ]}
              onPress={() => {
                setSource(item.id);
                s.setSearchSource(item.id);
              }}>
              <Text
                style={[
                  styles.chipTxt,
                  { color: active ? '#0a0a12' : palette.textMuted },
                ]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.searchBar}>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              color: palette.text,
            },
          ]}
          placeholder="Трек, артист или ссылка…"
          placeholderTextColor={palette.textMuted}
          value={q}
          onChangeText={setQ}
          onSubmitEditing={onSearch}
          returnKeyType="search"
          keyboardAppearance={palette.isLight ? 'light' : 'dark'}
        />
        <Pressable
          style={[styles.goBtn, { backgroundColor: palette.accent }]}
          onPress={onSearch}
          disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#0a0a12" />
          ) : (
            <Text style={styles.goBtnTxt}>Найти</Text>
          )}
        </Pressable>
      </View>

      {gateReason ? (
        <View style={[styles.banner, { backgroundColor: palette.accentSoft }]}>
          <Text style={[styles.bannerTxt, { color: palette.text }]}>{gateReason}</Text>
        </View>
      ) : null}
      {msg && !gateReason ? (
        <Text style={[styles.msg, { color: palette.textMuted }]}>{msg}</Text>
      ) : null}

      <FlatList
        data={tracks}
        keyExtractor={item => `${item.source}:${item.id}`}
        contentContainerStyle={{ paddingBottom: 155, paddingTop: 4 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        renderItem={({ item }) => {
          const key = `${item.source}:${item.id}`;
          const busy = resolvingId === key;
          const liked = isLiked(item);
          return (
            <Pressable
              style={[
                styles.trackRow,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
              onPress={() => void onPlay(item)}
              disabled={busy}>
              {item.cover ? (
                <Image source={{ uri: item.cover }} style={styles.cover} />
              ) : (
                <View style={[styles.cover, { backgroundColor: palette.surfaceAlt }]}>
                  <SolarPlayIcon color={palette.accent} size={16} />
                </View>
              )}
              <View style={styles.trackMeta}>
                <Text
                  style={[
                    styles.trackTitle,
                    { color: palette.text, fontSize: Math.round(14 * fontScale) },
                  ]}
                  numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.trackArt, { color: palette.textMuted }]} numberOfLines={1}>
                  {item.artist} · {item.source}
                </Text>
              </View>
              <Pressable onPress={() => toggleLike(item)} hitSlop={8}>
                <SolarHeartIcon
                  color={liked ? palette.accent : palette.textMuted}
                  size={19}
                  filled={liked}
                />
              </Pressable>
              {busy ? (
                <ActivityIndicator color={palette.accent} size="small" />
              ) : (
                <View style={[styles.playPill, { backgroundColor: palette.accentSoft }]}>
                  <SolarPlayIcon color={palette.accent} size={14} />
                </View>
              )}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 18 },
  title: { fontWeight: '800', marginBottom: 12 },
  sourcesScroll: { maxHeight: 42, marginBottom: 10 },
  sourcesRow: { gap: 8, alignItems: 'center' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipTxt: { fontSize: 12.5, fontWeight: '700' },
  searchBar: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  input: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  goBtn: {
    borderRadius: 16,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goBtnTxt: { color: '#0a0a12', fontSize: 14, fontWeight: '800' },
  banner: {
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  bannerTxt: { fontSize: 12.5, fontWeight: '600' },
  msg: { fontSize: 12, marginBottom: 8 },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  trackTitle: { fontWeight: '700' },
  trackArt: { fontSize: 12, marginTop: 2 },
  playPill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
