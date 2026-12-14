import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDotifyUI } from '../constants/dotifyTheme';
import { fontFamilyForId } from '../constants/fontChoices';
import { useFlowSettings } from '../context/FlowSettingsContext';
import { usePlayback } from '../context/PlaybackContext';
import { SolarPauseIcon, SolarPlayIcon, SolarStopIcon } from './DotifyIcons';

export function MiniPlayer() {
  const { current, playing, togglePlay, stop, error } = usePlayback();
  const { fontId } = useFlowSettings();
  const { palette, setPlayerOpen } = useDotifyUI();
  const [progress, setProgress] = useState(0.28);

  const titleFont = fontFamilyForId(fontId);

  useEffect(() => {
    if (!playing || !current) return;
    const t = setInterval(() => {
      setProgress(p => (p >= 0.99 ? 0.02 : Number((p + 0.008).toFixed(3))));
    }, 600);
    return () => clearInterval(t);
  }, [playing, current]);

  if (!current) return null;

  return (
    <Pressable style={styles.wrap} onPress={() => setPlayerOpen(true)}>
      {error ? <Text style={styles.err}>{error}</Text> : null}
      <View style={styles.row}>
        {current.cover ? (
          <Image source={{ uri: current.cover }} style={styles.cover} />
        ) : (
          <View style={[styles.cover, { backgroundColor: palette.surfaceAlt }]}>
            <Text style={{ color: palette.accent, fontSize: 15 }}>♪</Text>
          </View>
        )}
        <View style={styles.meta}>
          <Text
            style={[
              styles.title,
              { color: palette.text },
              titleFont ? { fontFamily: titleFont } : null,
            ]}
            numberOfLines={1}>
            {current.title}
          </Text>
          <Text style={[styles.art, { color: palette.textMuted }]} numberOfLines={1}>
            {current.artist} · {current.source}
          </Text>
        </View>
        <Pressable
          style={[styles.btn, { backgroundColor: palette.accentSoft }]}
          onPress={e => {
            e.stopPropagation();
            togglePlay();
          }}>
          {playing ? (
            <SolarPauseIcon color={palette.accent} size={18} />
          ) : (
            <SolarPlayIcon color={palette.accent} size={18} />
          )}
        </Pressable>
        <Pressable
          style={[styles.btn, { backgroundColor: palette.surfaceAlt }]}
          onPress={e => {
            e.stopPropagation();
            stop();
          }}>
          <SolarStopIcon color={palette.textMuted} size={16} />
        </Pressable>
      </View>

      {/* Тонкая полоска прогресса по нижнему краю мини-плеера */}
      <View style={[styles.progressTrack, { backgroundColor: palette.border }]}>
        <View
          style={[
            styles.progressFill,
            {
              backgroundColor: palette.accent,
              width: `${Math.round(progress * 100)}%`,
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'transparent',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 6,
  },
  err: { color: '#fca5a5', fontSize: 11, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cover: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700' },
  art: { fontSize: 12, marginTop: 1 },
  btn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 2,
    borderRadius: 1,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: 2,
    borderRadius: 1,
  },
});
