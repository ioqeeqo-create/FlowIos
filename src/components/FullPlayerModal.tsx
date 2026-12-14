import { BlurView } from '@react-native-community/blur';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import {
  useDotifyUI,
  type PlayerBgMode,
  type PlayerDisplayMode,
} from '../constants/dotifyTheme';
import { fontFamilyForId } from '../constants/fontChoices';
import { useFlowSettings } from '../context/FlowSettingsContext';
import { usePlayback } from '../context/PlaybackContext';
import {
  SolarChevronDownIcon,
  SolarDownloadIcon,
  SolarHeartIcon,
  SolarPauseIcon,
  SolarPlayIcon,
  SolarPlusIcon,
  SolarSlidersIcon,
  SolarStopIcon,
} from './DotifyIcons';

const { width: SCREEN_W } = Dimensions.get('window');

const DISPLAY_MODES: { id: PlayerDisplayMode; label: string }[] = [
  { id: 'large', label: 'Большой' },
  { id: 'standard', label: 'Стандартный' },
  { id: 'vinyl', label: 'Пластинка' },
];

const BG_MODES: { id: PlayerBgMode; label: string }[] = [
  { id: 'blob', label: 'Пятно' },
  { id: 'blur', label: 'Размытие' },
  { id: 'dim', label: 'Затемнение' },
  { id: 'animated', label: 'Анимированный' },
];

export function FullPlayerModal() {
  const insets = useSafeAreaInsets();
  const { current, streamUrl, playing, statusText, error, togglePlay, stop } =
    usePlayback();
  const { fontId } = useFlowSettings();
  const {
    palette,
    fontScale,
    playerMode,
    playerBg,
    playerOpen,
    setPlayerOpen,
    setPlayerMode,
    setPlayerBg,
    isLiked,
    toggleLike,
  } = useDotifyUI();

  const [progress, setProgress] = useState(0.32);
  const [showLyrics, setShowLyrics] = useState(false);
  const [showPlayerSettings, setShowPlayerSettings] = useState(false);

  const spin = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0.65)).current;

  const titleFont = fontFamilyForId(fontId);
  const liked = isLiked(current);

  useEffect(() => {
    if (!playing || !playerOpen) return;
    const t = setInterval(() => {
      setProgress(p => (p >= 0.99 ? 0 : Number((p + 0.005).toFixed(3))));
    }, 500);
    return () => clearInterval(t);
  }, [playing, playerOpen]);

  useEffect(() => {
    if (playerMode !== 'vinyl' || !playing || !playerOpen) {
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 9000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [playerMode, playing, playerOpen, spin]);

  useEffect(() => {
    if (playerBg !== 'animated' || !playerOpen) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0.45,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [playerBg, playerOpen, glow]);

  const bars = useMemo(() => {
    const seed = (current?.title || 'flow').length;
    return Array.from({ length: 42 }, (_, i) => {
      const h = 10 + ((Math.sin(i * 0.65 + seed) + 1) * 0.5) * 24;
      return Math.round(h);
    });
  }, [current?.title]);

  if (!current) return null;

  const spinDeg = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const renderBackground = () => {
    const bgColor = palette.isLight ? '#100e18' : palette.bg;
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: bgColor }]}>
        {current.cover && (playerBg === 'blur' || playerBg === 'dim') ? (
          <Image
            source={{ uri: current.cover }}
            style={StyleSheet.absoluteFill}
            blurRadius={playerBg === 'blur' ? 28 : 4}
          />
        ) : null}

        {playerBg === 'blur' && Platform.OS === 'ios' ? (
          <BlurView
            style={StyleSheet.absoluteFill}
            blurType="dark"
            blurAmount={36}
            reducedTransparencyFallbackColor="#0a0a12"
          />
        ) : null}

        {playerBg === 'blob' ? (
          <>
            <View
              style={[
                styles.blob,
                { top: -60, left: -40, backgroundColor: palette.accent, opacity: 0.28 },
              ]}
            />
            <View
              style={[
                styles.blob,
                { bottom: 80, right: -60, backgroundColor: '#6366f1', opacity: 0.22 },
              ]}
            />
          </>
        ) : null}

        {playerBg === 'animated' ? (
          <Animated.View
            style={[
              styles.blob,
              {
                top: 40,
                alignSelf: 'center',
                width: SCREEN_W * 0.9,
                height: SCREEN_W * 0.9,
                borderRadius: SCREEN_W * 0.45,
                backgroundColor: palette.accent,
                opacity: glow.interpolate({ inputRange: [0.45, 1], outputRange: [0.16, 0.36] }),
              },
            ]}
          />
        ) : null}

        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor:
                playerBg === 'dim' ? 'rgba(5,5,10,0.78)' : 'rgba(6,6,12,0.52)',
            },
          ]}
        />
      </View>
    );
  };

  return (
    <Modal
      visible={playerOpen}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={() => setPlayerOpen(false)}>
      <View style={styles.root}>
        {renderBackground()}

        {/* Режим «Большой»: обложка на всю верхнюю часть с мягким градиентным фейдом */}
        {playerMode === 'large' ? (
          <View style={styles.largeCoverWrap} pointerEvents="none">
            {current.cover ? (
              <Image source={{ uri: current.cover }} style={styles.largeCoverImg} />
            ) : (
              <View style={[styles.largeCoverImg, { backgroundColor: '#1b152a' }]} />
            )}
            <View style={styles.fadeStep1} />
            <View style={styles.fadeStep2} />
            <View style={styles.fadeStep3} />
          </View>
        ) : null}

        <View style={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 14 }]}>
          {/* Top bar */}
          <View style={styles.topBar}>
            <Pressable style={styles.iconBtn} onPress={() => setPlayerOpen(false)}>
              <SolarChevronDownIcon color="#ffffff" size={24} />
            </Pressable>
            <View style={styles.topCenter}>
              <Text style={styles.topKicker}>СЕЙЧАС ИГРАЕТ</Text>
              <Text style={styles.topSource} numberOfLines={1}>
                {current.source.toUpperCase()}
              </Text>
            </View>
            <Pressable
              style={styles.iconBtn}
              onPress={() => setShowPlayerSettings(v => !v)}>
              <SolarSlidersIcon color={showPlayerSettings ? palette.accent : '#ffffff'} size={20} />
            </Pressable>
          </View>

          {/* Artwork area for Standard & Vinyl modes */}
          <View style={styles.artStage}>
            {playerMode === 'standard' ? (
              current.cover ? (
                <Image source={{ uri: current.cover }} style={styles.standardCover} />
              ) : (
                <View style={[styles.standardCover, styles.coverPh]}>
                  <Text style={styles.coverPhTxt}>♪</Text>
                </View>
              )
            ) : null}

            {playerMode === 'vinyl' ? (
              <Animated.View style={[styles.vinylOuter, { transform: [{ rotate: spinDeg }] }]}>
                <View style={styles.vinylRing} />
                {current.cover ? (
                  <Image source={{ uri: current.cover }} style={styles.vinylCenter} />
                ) : (
                  <View style={[styles.vinylCenter, { backgroundColor: palette.accent }]} />
                )}
                <View style={styles.vinylHole} />
              </Animated.View>
            ) : null}
          </View>

          {/* Optional inline lyrics or player settings */}
          {showPlayerSettings ? (
            <View style={styles.panelCard}>
              <Text style={styles.panelLabel}>Режим плеера</Text>
              <View style={styles.chipRow}>
                {DISPLAY_MODES.map(m => (
                  <Pressable
                    key={m.id}
                    style={[
                      styles.chip,
                      playerMode === m.id && {
                        backgroundColor: palette.accent,
                        borderColor: palette.accent,
                      },
                    ]}
                    onPress={() => setPlayerMode(m.id)}>
                    <Text
                      style={[
                        styles.chipTxt,
                        playerMode === m.id && { color: '#0a0a12' },
                      ]}>
                      {m.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={[styles.panelLabel, { marginTop: 10 }]}>Фон плеера</Text>
              <View style={styles.chipRow}>
                {BG_MODES.map(b => (
                  <Pressable
                    key={b.id}
                    style={[
                      styles.chip,
                      playerBg === b.id && {
                        backgroundColor: palette.accent,
                        borderColor: palette.accent,
                      },
                    ]}
                    onPress={() => setPlayerBg(b.id)}>
                    <Text
                      style={[
                        styles.chipTxt,
                        playerBg === b.id && { color: '#0a0a12' },
                      ]}>
                      {b.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {showLyrics ? (
            <ScrollView style={styles.lyricsBox} contentContainerStyle={{ padding: 12 }}>
              <Text style={styles.lyricsTitle}>Текст трека</Text>
              <Text style={styles.lyricsBody}>
                {`${current.title} — ${current.artist}\n\nСинхронизированный текст (караоке) появится здесь после получения метаданных от источника (${current.source}).`}
              </Text>
            </ScrollView>
          ) : null}

          {/* Track Meta */}
          <View style={styles.metaBlock}>
            <Text
              style={[
                styles.trackTitle,
                { fontSize: Math.round(23 * fontScale) },
                titleFont ? { fontFamily: titleFont } : null,
              ]}
              numberOfLines={2}>
              {current.title}
            </Text>
            <Text
              style={[styles.trackArtist, { fontSize: Math.round(15 * fontScale) }]}
              numberOfLines={1}>
              {current.artist}
            </Text>
            {error ? <Text style={styles.errTxt}>{error}</Text> : null}
            {statusText ? <Text style={styles.statusTxt}>{statusText}</Text> : null}
          </View>

          {/* Waveform Scrubber */}
          <Pressable
            style={styles.waveWrap}
            onPress={e => {
              const x = e.nativeEvent.locationX;
              const ratio = Math.max(0, Math.min(1, x / (SCREEN_W - 44)));
              setProgress(ratio);
            }}>
            <Svg width={SCREEN_W - 44} height={42} viewBox={`0 0 ${bars.length * 7} 42`}>
              {bars.map((h, idx) => {
                const filledBar = idx / bars.length <= progress;
                return (
                  <Rect
                    key={idx}
                    x={idx * 7}
                    y={(42 - h) / 2}
                    width={4}
                    height={h}
                    rx={2}
                    fill={filledBar ? palette.accent : 'rgba(255,255,255,0.26)'}
                  />
                );
              })}
            </Svg>
          </Pressable>

          {/* Main transport controls */}
          <View style={styles.controlsRow}>
            <Pressable style={styles.secControl} onPress={stop}>
              <SolarStopIcon color="#ffffff" size={20} />
            </Pressable>
            <Pressable
              style={[styles.playControl, { backgroundColor: palette.accent }]}
              onPress={togglePlay}>
              {playing ? (
                <SolarPauseIcon color="#0a0a12" size={28} />
              ) : (
                <SolarPlayIcon color="#0a0a12" size={28} />
              )}
            </Pressable>
            <Pressable
              style={styles.secControl}
              onPress={() => setShowLyrics(v => !v)}>
              <Text style={[styles.tBadge, showLyrics && { color: palette.accent }]}>T</Text>
            </Pressable>
          </View>

          {/* Capsule: Далее: [трек] */}
          <View style={styles.nextCapsule}>
            <Text style={styles.nextLabel}>Далее:</Text>
            <Text style={styles.nextValue} numberOfLines={1}>
              {current.artist} — поток {current.source}
            </Text>
          </View>

          {/* Bottom action pills */}
          <View style={styles.actionPills}>
            <Pressable
              style={styles.pillBtn}
              onPress={() => Alert.alert('Плейлист', `«${current.title}» добавлен в очередь`)}>
              <SolarPlusIcon color="#ffffff" size={18} />
            </Pressable>
            <Pressable
              style={[styles.pillBtn, liked && { backgroundColor: palette.accentSoft }]}
              onPress={() => toggleLike(current)}>
              <SolarHeartIcon
                color={liked ? palette.accent : '#ffffff'}
                size={18}
                filled={liked}
              />
            </Pressable>
            <Pressable
              style={styles.pillBtn}
              onPress={() =>
                Alert.alert(
                  'Поток',
                  streamUrl ? 'URL потока активен в сессии воспроизведения.' : 'Нет активного потока.',
                )
              }>
              <SolarDownloadIcon color="#ffffff" size={18} />
            </Pressable>
            <Pressable
              style={[styles.pillBtn, showLyrics && { backgroundColor: palette.accentSoft }]}
              onPress={() => setShowLyrics(v => !v)}>
              <Text style={[styles.pillTxt, showLyrics && { color: palette.accent }]}>T</Text>
            </Pressable>
            <Pressable
              style={[
                styles.pillBtn,
                showPlayerSettings && { backgroundColor: palette.accentSoft },
              ]}
              onPress={() => setShowPlayerSettings(v => !v)}>
              <SolarSlidersIcon
                color={showPlayerSettings ? palette.accent : '#ffffff'}
                size={18}
              />
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#07070d' },
  blob: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  largeCoverWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '58%',
    overflow: 'hidden',
  },
  largeCoverImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  fadeStep1: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 90,
    height: 70,
    backgroundColor: 'rgba(7,7,13,0.32)',
  },
  fadeStep2: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 35,
    height: 55,
    backgroundColor: 'rgba(7,7,13,0.68)',
  },
  fadeStep3: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 36,
    backgroundColor: 'rgba(7,7,13,0.96)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 22,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenter: { alignItems: 'center' },
  topKicker: { color: 'rgba(255,255,255,0.65)', fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  topSource: { color: '#ffffff', fontSize: 12, fontWeight: '700', marginTop: 2 },
  artStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 160,
  },
  standardCover: {
    width: Math.min(SCREEN_W - 72, 280),
    height: Math.min(SCREEN_W - 72, 280),
    borderRadius: 24,
  },
  coverPh: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  coverPhTxt: { color: '#ffffff', fontSize: 56 },
  vinylOuter: {
    width: 244,
    height: 244,
    borderRadius: 122,
    backgroundColor: '#111118',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vinylRing: {
    position: 'absolute',
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  vinylCenter: {
    width: 104,
    height: 104,
    borderRadius: 52,
  },
  vinylHole: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#07070d',
  },
  panelCard: {
    backgroundColor: 'rgba(15,15,24,0.86)',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    marginBottom: 10,
  },
  panelLabel: { color: '#a1a1b5', fontSize: 11, fontWeight: '700', marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  chipTxt: { color: '#f4f4f8', fontSize: 12, fontWeight: '600' },
  lyricsBox: {
    maxHeight: 130,
    backgroundColor: 'rgba(15,15,24,0.82)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    marginBottom: 10,
  },
  lyricsTitle: { color: '#ffffff', fontSize: 13, fontWeight: '700', marginBottom: 4 },
  lyricsBody: { color: '#cbd5e1', fontSize: 13, lineHeight: 19 },
  metaBlock: { marginBottom: 12 },
  trackTitle: { color: '#ffffff', fontWeight: '800' },
  trackArtist: { color: 'rgba(255,255,255,0.72)', marginTop: 4, fontWeight: '600' },
  errTxt: { color: '#fca5a5', fontSize: 12, marginTop: 4 },
  statusTxt: { color: 'rgba(255,255,255,0.5)', fontSize: 11, marginTop: 2 },
  waveWrap: { marginBottom: 14, alignItems: 'center' },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    marginBottom: 16,
  },
  secControl: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playControl: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tBadge: { color: '#ffffff', fontSize: 18, fontWeight: '800' },
  nextCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    marginBottom: 12,
  },
  nextLabel: { color: 'rgba(255,255,255,0.55)', fontSize: 12, fontWeight: '700' },
  nextValue: { color: '#ffffff', fontSize: 12, fontWeight: '600', flex: 1 },
  actionPills: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  pillBtn: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  pillTxt: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
});
