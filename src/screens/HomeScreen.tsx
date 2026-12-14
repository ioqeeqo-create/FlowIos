import { useNavigation } from '@react-navigation/native';
import React from 'react';
import {
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import {
  DotifyLogoMark,
  SolarPlayIcon,
  SolarPauseIcon,
} from '../components/DotifyIcons';
import { HalftoneHeart } from '../components/HalftoneHeart';
import { useDotifyUI } from '../constants/dotifyTheme';
import { fontFamilyForId } from '../constants/fontChoices';
import { useFlowSettings } from '../context/FlowSettingsContext';
import { usePlayback } from '../context/PlaybackContext';
import { TabIconSearch } from '../navigation/TabNavIcons';

const COLLECTIONS = [
  { id: 'c1', title: 'Ночной синт', sub: 'Под настроение', color: '#7c3aed', query: 'synthwave' },
  { id: 'c2', title: 'Энергия дня', sub: 'Быстрый ритм', color: '#db2777', query: 'phonk' },
  { id: 'c3', title: 'Глубокий фокус', sub: 'Без слов', color: '#2563eb', query: 'ambient' },
  { id: 'c4', title: 'Открытия', sub: 'Свежие релизы', color: '#059669', query: 'indie' },
];

function DotMatrixOverlay() {
  const dots = [];
  for (let y = 8; y < 96; y += 12) {
    for (let x = 8; x < 96; x += 12) {
      dots.push({ x, y });
    }
  }
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 100 100"
      style={StyleSheet.absoluteFill}
      pointerEvents="none">
      {dots.map((d, i) => (
        <Circle key={i} cx={d.x} cy={d.y} r={1.8} fill="#ffffff" opacity={0.14} />
      ))}
    </Svg>
  );
}

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { backgroundUri, coverUri, fontId } = useFlowSettings();
  const { current, playing, togglePlay } = usePlayback();
  const { palette, fontScale, likedTracks, setPlayerOpen } = useDotifyUI();
  const titleFont = fontFamilyForId(fontId);

  const onWavePlay = () => {
    if (current) {
      togglePlay();
      setPlayerOpen(true);
    } else {
      navigation.navigate('Search');
    }
  };

  const content = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={{
        paddingTop: insets.top + 10,
        paddingHorizontal: 18,
        paddingBottom: 150,
      }}
      showsVerticalScrollIndicator={false}>
      {/* Верхний бар: логотип + поиск */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          {coverUri ? (
            <Image source={{ uri: coverUri }} style={[styles.avatar, { borderColor: palette.accent }]} />
          ) : (
            <View style={[styles.logoBadge, { backgroundColor: palette.accentSoft }]}>
              <DotifyLogoMark color={palette.accent} size={22} />
            </View>
          )}
          <View>
            <Text
              style={[
                styles.brandTitle,
                { color: palette.text, fontSize: Math.round(22 * fontScale) },
                titleFont ? { fontFamily: titleFont } : null,
              ]}>
              Nexory
            </Text>
            <Text style={[styles.brandSub, { color: palette.textMuted }]}>
              {likedTracks.length > 0 ? `${likedTracks.length} в избранном` : 'Персональное радио'}
            </Text>
          </View>
        </View>

        <Pressable
          style={[
            styles.searchPill,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
          onPress={() => navigation.navigate('Search')}>
          <TabIconSearch color={palette.textMuted} focused={false} size={17} />
          <Text style={[styles.searchPillTxt, { color: palette.textMuted }]}>Поиск</Text>
        </Pressable>
      </View>

      {/* Крупный блок «Моей волны» с точечным сердцем (halftone dot-matrix) */}
      <View
        style={[
          styles.waveCard,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}>
        <View style={styles.waveGlow} pointerEvents="none" />
        <HalftoneHeart size={138} accent={palette.accent} playing={playing} />
        <Text
          style={[
            styles.waveTitle,
            { color: palette.text, fontSize: Math.round(26 * fontScale) },
            titleFont ? { fontFamily: titleFont } : null,
          ]}>
          Моя волна
        </Text>
        <Text style={[styles.waveSub, { color: palette.textMuted }]}>
          {current
            ? `Сейчас: ${current.title} — ${current.artist}`
            : 'Бесконечный поток под ваше настроение'}
        </Text>

        <Pressable
          style={[styles.wavePlayBtn, { backgroundColor: palette.accent }]}
          onPress={onWavePlay}>
          {playing ? (
            <SolarPauseIcon color="#0a0a12" size={20} />
          ) : (
            <SolarPlayIcon color="#0a0a12" size={20} />
          )}
          <Text style={styles.wavePlayTxt}>
            {playing ? 'Пауза · Открыть плеер' : current ? 'Продолжить' : 'Найти трек в волну'}
          </Text>
        </Pressable>
      </View>

      {/* Горизонтальные карточки подборок с матричным фильтром */}
      <View style={styles.sectionHeader}>
        <Text
          style={[
            styles.sectionTitle,
            { color: palette.text, fontSize: Math.round(18 * fontScale) },
            titleFont ? { fontFamily: titleFont } : null,
          ]}>
          Подборки
        </Text>
        <Text style={[styles.sectionMeta, { color: palette.textMuted }]}>Шлюз</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cardsRow}>
        {COLLECTIONS.map(item => (
          <Pressable
            key={item.id}
            style={[
              styles.colCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
            onPress={() => navigation.navigate('Search', { initialQuery: item.query })}>
            <View style={[styles.colCover, { backgroundColor: item.color }]}>
              <DotMatrixOverlay />
              <DotifyLogoMark color="rgba(255,255,255,0.85)" size={28} />
            </View>
            <Text
              style={[
                styles.colTitle,
                { color: palette.text, fontSize: Math.round(14 * fontScale) },
                titleFont ? { fontFamily: titleFont } : null,
              ]}
              numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={[styles.colSub, { color: palette.textMuted }]} numberOfLines={1}>
              {item.sub}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </ScrollView>
  );

  if (backgroundUri) {
    return (
      <ImageBackground
        source={{ uri: backgroundUri }}
        style={[styles.flex, { backgroundColor: palette.bg }]}
        imageStyle={{ opacity: 0.4 }}>
        <View style={[styles.flex, { backgroundColor: 'rgba(7,7,13,0.68)' }]}>{content}</View>
      </ImageBackground>
    );
  }

  return <View style={[styles.flex, { backgroundColor: palette.bg }]}>{content}</View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 14, borderWidth: 1.5 },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { fontWeight: '800', letterSpacing: 0.2 },
  brandSub: { fontSize: 12, marginTop: 1 },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  searchPillTxt: { fontSize: 13, fontWeight: '600' },
  waveCard: {
    borderRadius: 28,
    paddingVertical: 26,
    paddingHorizontal: 20,
    borderWidth: 1,
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 24,
  },
  waveGlow: {
    position: 'absolute',
    top: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(168,85,247,0.12)',
  },
  waveTitle: { fontWeight: '800', marginTop: 10 },
  waveSub: { fontSize: 13, textAlign: 'center', marginTop: 6, marginBottom: 18 },
  wavePlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 999,
  },
  wavePlayTxt: { color: '#0a0a12', fontSize: 14, fontWeight: '800' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: { fontWeight: '800' },
  sectionMeta: { fontSize: 12, fontWeight: '600' },
  cardsRow: { gap: 12, paddingRight: 10 },
  colCard: {
    width: 146,
    borderRadius: 20,
    padding: 10,
    borderWidth: 1,
  },
  colCover: {
    width: '100%',
    height: 118,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  colTitle: { fontWeight: '700' },
  colSub: { fontSize: 12, marginTop: 2 },
});
