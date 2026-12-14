import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { FlowTrack } from '../types/flowTrack';

export type DotifyThemeId = 'amoled' | 'dark' | 'light' | 'track';
export type PlayerDisplayMode = 'large' | 'standard' | 'vinyl';
export type PlayerBgMode = 'blob' | 'blur' | 'dim' | 'animated';

export type DotifyPalette = {
  id: DotifyThemeId;
  label: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  isLight: boolean;
};

export const DOTIFY_THEMES: Record<DotifyThemeId, DotifyPalette> = {
  amoled: {
    id: 'amoled',
    label: 'AMOLED',
    bg: '#000000',
    surface: '#0c0c10',
    surfaceAlt: '#15151c',
    border: 'rgba(255,255,255,0.10)',
    text: '#ffffff',
    textMuted: '#8e8e9e',
    accent: '#c084fc',
    accentSoft: 'rgba(192,132,252,0.18)',
    isLight: false,
  },
  dark: {
    id: 'dark',
    label: 'Тёмная',
    bg: '#07070d',
    surface: '#11111b',
    surfaceAlt: '#1b1b29',
    border: 'rgba(255,255,255,0.11)',
    text: '#f5f5fa',
    textMuted: '#9898aa',
    accent: '#a855f7',
    accentSoft: 'rgba(168,85,247,0.20)',
    isLight: false,
  },
  light: {
    id: 'light',
    label: 'Светлая',
    bg: '#f4f4f8',
    surface: '#ffffff',
    surfaceAlt: '#e9e9f2',
    border: 'rgba(15,15,25,0.10)',
    text: '#111118',
    textMuted: '#5f5f73',
    accent: '#7c3aed',
    accentSoft: 'rgba(124,58,237,0.14)',
    isLight: true,
  },
  track: {
    id: 'track',
    label: 'Трек',
    bg: '#0d0716',
    surface: '#171024',
    surfaceAlt: '#221835',
    border: 'rgba(192,132,252,0.24)',
    text: '#faf5ff',
    textMuted: '#b7a8cc',
    accent: '#e879f9',
    accentSoft: 'rgba(232,121,249,0.20)',
    isLight: false,
  },
};

const STORAGE_KEYS = {
  themeId: 'flow:ui:themeId',
  fontScale: 'flow:ui:fontScale',
  glassBlur: 'flow:ui:glassBlur',
  glassAlpha: 'flow:ui:glassAlpha',
  playerMode: 'flow:ui:playerMode',
  playerBg: 'flow:ui:playerBg',
  likedTracks: 'flow:ui:likedTracks',
} as const;

export type DotifyUIContextValue = {
  themeId: DotifyThemeId;
  palette: DotifyPalette;
  fontScale: number;
  glassBlur: number;
  glassAlpha: number;
  playerMode: PlayerDisplayMode;
  playerBg: PlayerBgMode;
  playerOpen: boolean;
  likedTracks: FlowTrack[];
  setThemeId: (id: DotifyThemeId) => void;
  setFontScale: (v: number) => void;
  setGlassBlur: (v: number) => void;
  setGlassAlpha: (v: number) => void;
  setPlayerMode: (m: PlayerDisplayMode) => void;
  setPlayerBg: (b: PlayerBgMode) => void;
  setPlayerOpen: (open: boolean) => void;
  isLiked: (track: FlowTrack | null) => boolean;
  toggleLike: (track: FlowTrack) => void;
};

const DotifyUIContext = createContext<DotifyUIContextValue | null>(null);

export function DotifyUIProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<DotifyThemeId>('dark');
  const [fontScale, setFontScaleState] = useState(1);
  const [glassBlur, setGlassBlurState] = useState(44);
  const [glassAlpha, setGlassAlphaState] = useState(0.42);
  const [playerMode, setPlayerModeState] = useState<PlayerDisplayMode>('large');
  const [playerBg, setPlayerBgState] = useState<PlayerBgMode>('blob');
  const [playerOpen, setPlayerOpen] = useState(false);
  const [likedTracks, setLikedTracks] = useState<FlowTrack[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const keys = Object.values(STORAGE_KEYS);
        const vals = await Promise.all(keys.map(k => AsyncStorage.getItem(k)));
        if (cancelled) return;
        const map = Object.fromEntries(keys.map((k, i) => [k, vals[i]]));
        const t = map[STORAGE_KEYS.themeId] as DotifyThemeId | null;
        if (t && t in DOTIFY_THEMES) setThemeIdState(t);
        const fs = Number(map[STORAGE_KEYS.fontScale]);
        if (fs >= 0.85 && fs <= 1.25) setFontScaleState(fs);
        const gb = Number(map[STORAGE_KEYS.glassBlur]);
        if (!Number.isNaN(gb) && gb >= 0 && gb <= 80) setGlassBlurState(gb);
        const ga = Number(map[STORAGE_KEYS.glassAlpha]);
        if (!Number.isNaN(ga) && ga >= 0.1 && ga <= 0.95) setGlassAlphaState(ga);
        const pm = map[STORAGE_KEYS.playerMode] as PlayerDisplayMode | null;
        if (pm === 'large' || pm === 'standard' || pm === 'vinyl') setPlayerModeState(pm);
        const pb = map[STORAGE_KEYS.playerBg] as PlayerBgMode | null;
        if (pb === 'blob' || pb === 'blur' || pb === 'dim' || pb === 'animated') {
          setPlayerBgState(pb);
        }
        const rawLikes = map[STORAGE_KEYS.likedTracks];
        if (rawLikes) {
          const parsed = JSON.parse(rawLikes);
          if (Array.isArray(parsed)) setLikedTracks(parsed);
        }
      } catch {
        // Ignore corrupted local UI cache
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setThemeId = useCallback((id: DotifyThemeId) => {
    setThemeIdState(id);
    void AsyncStorage.setItem(STORAGE_KEYS.themeId, id);
  }, []);

  const setFontScale = useCallback((v: number) => {
    const clamped = Math.max(0.85, Math.min(1.25, Number(v.toFixed(2))));
    setFontScaleState(clamped);
    void AsyncStorage.setItem(STORAGE_KEYS.fontScale, String(clamped));
  }, []);

  const setGlassBlur = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(80, Math.round(v)));
    setGlassBlurState(clamped);
    void AsyncStorage.setItem(STORAGE_KEYS.glassBlur, String(clamped));
  }, []);

  const setGlassAlpha = useCallback((v: number) => {
    const clamped = Math.max(0.1, Math.min(0.95, Number(v.toFixed(2))));
    setGlassAlphaState(clamped);
    void AsyncStorage.setItem(STORAGE_KEYS.glassAlpha, String(clamped));
  }, []);

  const setPlayerMode = useCallback((m: PlayerDisplayMode) => {
    setPlayerModeState(m);
    void AsyncStorage.setItem(STORAGE_KEYS.playerMode, m);
  }, []);

  const setPlayerBg = useCallback((b: PlayerBgMode) => {
    setPlayerBgState(b);
    void AsyncStorage.setItem(STORAGE_KEYS.playerBg, b);
  }, []);

  const isLiked = useCallback(
    (track: FlowTrack | null) => {
      if (!track) return false;
      return likedTracks.some(t => t.id === track.id && t.source === track.source);
    },
    [likedTracks],
  );

  const toggleLike = useCallback((track: FlowTrack) => {
    setLikedTracks(prev => {
      const exists = prev.some(t => t.id === track.id && t.source === track.source);
      const next = exists
        ? prev.filter(t => !(t.id === track.id && t.source === track.source))
        : [track, ...prev];
      void AsyncStorage.setItem(STORAGE_KEYS.likedTracks, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo<DotifyUIContextValue>(
    () => ({
      themeId,
      palette: DOTIFY_THEMES[themeId],
      fontScale,
      glassBlur,
      glassAlpha,
      playerMode,
      playerBg,
      playerOpen,
      likedTracks,
      setThemeId,
      setFontScale,
      setGlassBlur,
      setGlassAlpha,
      setPlayerMode,
      setPlayerBg,
      setPlayerOpen,
      isLiked,
      toggleLike,
    }),
    [
      themeId,
      fontScale,
      glassBlur,
      glassAlpha,
      playerMode,
      playerBg,
      playerOpen,
      likedTracks,
      setThemeId,
      setFontScale,
      setGlassBlur,
      setGlassAlpha,
      setPlayerMode,
      setPlayerBg,
      isLiked,
      toggleLike,
    ],
  );

  return <DotifyUIContext.Provider value={value}>{children}</DotifyUIContext.Provider>;
}

export function useDotifyUI() {
  const ctx = useContext(DotifyUIContext);
  if (!ctx) throw new Error('useDotifyUI must be used inside DotifyUIProvider');
  return ctx;
}
