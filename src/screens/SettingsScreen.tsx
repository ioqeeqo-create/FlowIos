import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  gatewayValidateVk,
  gatewayValidateYandex,
} from '../api/flowGateway';
import {
  DOTIFY_THEMES,
  useDotifyUI,
  type DotifyThemeId,
} from '../constants/dotifyTheme';
import { FONT_CHOICES, fontFamilyForId } from '../constants/fontChoices';
import { useFlowSettings } from '../context/FlowSettingsContext';

type SettingsTab = 'appearance' | 'services' | 'social';

async function validateFlowSocialToken(
  base: string,
  token: string,
): Promise<{ ok: boolean; message: string }> {
  const b = base.trim().replace(/\/$/, '');
  if (!b) return { ok: false, message: 'Укажите URL сервера' };
  if (!token.trim()) return { ok: false, message: 'Укажите токен (FLOW_SOCIAL_SECRET как Bearer)' };

  const url = `${b}/flow-api/v1/profile-public/flow`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token.trim()}` },
  });

  if (res.status === 401) {
    return { ok: false, message: '401: токен не принят сервером' };
  }
  if (res.status === 404) {
    return {
      ok: true,
      message: 'Токен принят (пользователь flow не найден — это нормально)',
    };
  }
  if (res.ok) {
    return { ok: true, message: 'Токен принят, ответ 200' };
  }
  const t = await res.text().catch(() => '');
  return { ok: false, message: `Ошибка ${res.status}${t ? `: ${t.slice(0, 120)}` : ''}` };
}

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const s = useFlowSettings();
  const ui = useDotifyUI();
  const { palette, fontScale } = ui;

  const {
    backgroundUri,
    coverUri,
    fontId,
    apiBase,
    apiToken,
    gatewayBase,
    gatewaySecret,
    spotifyToken,
    yandexToken,
    vkToken,
    soundcloudClientId,
    setBackgroundUri,
    setCoverUri,
    setFontId,
    setApiBase,
    setApiToken,
    setGatewayBase,
    setGatewaySecret,
    setSpotifyToken,
    setYandexToken,
    setVkToken,
    setSoundcloudClientId,
    setYandexValidated,
    setVkValidated,
    yandexValidated,
    vkValidated,
    resetAppearance,
  } = s;

  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [localBase, setLocalBase] = useState(apiBase);
  const [localToken, setLocalToken] = useState(apiToken);
  const [validating, setValidating] = useState(false);
  const [validateMsg, setValidateMsg] = useState<string | null>(null);
  const [valYandexMsg, setValYandexMsg] = useState<string | null>(null);
  const [valVkMsg, setValVkMsg] = useState<string | null>(null);
  const [busyY, setBusyY] = useState(false);
  const [busyV, setBusyV] = useState(false);

  useEffect(() => {
    setLocalBase(apiBase);
    setLocalToken(apiToken);
  }, [apiBase, apiToken]);

  const titleFont = fontFamilyForId(fontId);

  const pickMedia = useCallback(
    (kind: 'bg' | 'cover') => {
      launchImageLibrary(
        {
          mediaType: 'photo',
          selectionLimit: 1,
          quality: 1,
        },
        response => {
          if (response.didCancel) return;
          if (response.errorMessage) {
            Alert.alert('Галерея', response.errorMessage);
            return;
          }
          const uri = response.assets?.[0]?.uri;
          if (!uri) return;
          if (kind === 'bg') setBackgroundUri(uri);
          else setCoverUri(uri);
        },
      );
    },
    [setBackgroundUri, setCoverUri],
  );

  const onValidateSocial = useCallback(async () => {
    setValidateMsg(null);
    setApiBase(localBase);
    setApiToken(localToken);
    setValidating(true);
    try {
      const r = await validateFlowSocialToken(localBase, localToken);
      setValidateMsg(r.message);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setValidateMsg(`Сеть: ${msg}`);
    } finally {
      setValidating(false);
    }
  }, [localBase, localToken, setApiBase, setApiToken]);

  const onValidateYandex = useCallback(async () => {
    setValYandexMsg(null);
    setBusyY(true);
    try {
      const r = await gatewayValidateYandex(
        gatewayBase,
        gatewaySecret,
        yandexToken,
      );
      setValYandexMsg(r.message);
      setYandexValidated(r.ok);
    } catch (e: unknown) {
      setValYandexMsg(e instanceof Error ? e.message : String(e));
      setYandexValidated(false);
    } finally {
      setBusyY(false);
    }
  }, [gatewayBase, gatewaySecret, setYandexValidated, yandexToken]);

  const onValidateVk = useCallback(async () => {
    setValVkMsg(null);
    setBusyV(true);
    try {
      const r = await gatewayValidateVk(gatewayBase, gatewaySecret, vkToken);
      setValVkMsg(r.message);
      setVkValidated(r.ok);
    } catch (e: unknown) {
      setValVkMsg(e instanceof Error ? e.message : String(e));
      setVkValidated(false);
    } finally {
      setBusyV(false);
    }
  }, [gatewayBase, gatewaySecret, setVkValidated, vkToken]);

  const onResetLook = useCallback(() => {
    Alert.alert(
      'Сброс оформления',
      'Убрать фон, обложку и вернуть системный шрифт?',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Сбросить',
          style: 'destructive',
          onPress: () => {
            void resetAppearance();
            ui.setThemeId('dark');
            ui.setFontScale(1);
            ui.setGlassBlur(44);
            ui.setGlassAlpha(0.42);
          },
        },
      ],
    );
  }, [resetAppearance, ui]);

  const inputStyle = [
    styles.input,
    {
      backgroundColor: palette.surfaceAlt,
      borderColor: palette.border,
      color: palette.text,
    },
  ];

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: palette.bg, paddingTop: insets.top + 10 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Text
        style={[
          styles.screenTitle,
          { color: palette.text, fontSize: Math.round(28 * fontScale) },
          titleFont ? { fontFamily: titleFont } : null,
        ]}>
        Настройки
      </Text>

      {/* Переключатель вкладок */}
      <View
        style={[
          styles.segBar,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}>
        {(
          [
            { id: 'appearance', label: 'Кастомизация' },
            { id: 'services', label: 'Сервисы' },
            { id: 'social', label: 'Flow Social' },
          ] as const
        ).map(t => {
          const active = activeTab === t.id;
          return (
            <Pressable
              key={t.id}
              style={[
                styles.segBtn,
                active && { backgroundColor: palette.accent },
              ]}
              onPress={() => setActiveTab(t.id)}>
              <Text
                style={[
                  styles.segTxt,
                  { color: active ? '#0a0a12' : palette.textMuted },
                ]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + 150 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}>
        {activeTab === 'appearance' ? (
          <>
            {/* Мини-схема превью тем */}
            <Text style={[styles.section, { color: palette.text }]}>Тема интерфейса</Text>
            <View style={styles.themeGrid}>
              {(Object.keys(DOTIFY_THEMES) as DotifyThemeId[]).map(tid => {
                const th = DOTIFY_THEMES[tid];
                const active = ui.themeId === tid;
                return (
                  <Pressable
                    key={tid}
                    style={[
                      styles.themeCard,
                      {
                        backgroundColor: th.bg,
                        borderColor: active ? th.accent : palette.border,
                        borderWidth: active ? 2 : 1,
                      },
                    ]}
                    onPress={() => ui.setThemeId(tid)}>
                    {/* Мини-схема UI */}
                    <View style={[styles.miniHeader, { backgroundColor: th.surface }]}>
                      <View style={[styles.miniDot, { backgroundColor: th.accent }]} />
                      <View style={[styles.miniLine, { backgroundColor: th.textMuted }]} />
                    </View>
                    <View style={[styles.miniCard, { backgroundColor: th.surfaceAlt }]} />
                    <Text style={[styles.themeLabel, { color: th.text }]}>{th.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Шрифты */}
            <Text style={[styles.section, { color: palette.text, marginTop: 20 }]}>Шрифт</Text>
            <View style={styles.chipsWrap}>
              {FONT_CHOICES.map(fc => {
                const active = fontId === fc.id;
                return (
                  <Pressable
                    key={fc.id}
                    style={[
                      styles.fontChip,
                      {
                        backgroundColor: active ? palette.accent : palette.surface,
                        borderColor: active ? palette.accent : palette.border,
                      },
                    ]}
                    onPress={() => setFontId(fc.id)}>
                    <Text
                      style={[
                        styles.fontChipTxt,
                        { color: active ? '#0a0a12' : palette.text },
                        fc.iosFontFamily ? { fontFamily: fc.iosFontFamily } : null,
                      ]}>
                      {fc.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Размер шрифта */}
            <Text style={[styles.section, { color: palette.text, marginTop: 20 }]}>
              Размер шрифта ({Math.round(fontScale * 100)}%)
            </Text>
            <View style={styles.chipsWrap}>
              {[0.9, 1.0, 1.1, 1.2].map(sc => {
                const active = Math.abs(fontScale - sc) < 0.02;
                return (
                  <Pressable
                    key={sc}
                    style={[
                      styles.fontChip,
                      {
                        backgroundColor: active ? palette.accent : palette.surface,
                        borderColor: active ? palette.accent : palette.border,
                      },
                    ]}
                    onPress={() => ui.setFontScale(sc)}>
                    <Text
                      style={[
                        styles.fontChipTxt,
                        { color: active ? '#0a0a12' : palette.text },
                      ]}>
                      {Math.round(sc * 100)}%
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Стекло дока: Blur & Прозрачность */}
            <Text style={[styles.section, { color: palette.text, marginTop: 20 }]}>
              Эффект стекла (Док-бар)
            </Text>
            <View
              style={[
                styles.glassBox,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}>
              <View style={styles.sliderRow}>
                <Text style={[styles.sliderLabel, { color: palette.text }]}>
                  Размытие (Blur): {ui.glassBlur}
                </Text>
                <View style={styles.stepperRow}>
                  <Pressable
                    style={[styles.stepBtn, { backgroundColor: palette.surfaceAlt }]}
                    onPress={() => ui.setGlassBlur(ui.glassBlur - 8)}>
                    <Text style={[styles.stepTxt, { color: palette.text }]}>−</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.stepBtn, { backgroundColor: palette.surfaceAlt }]}
                    onPress={() => ui.setGlassBlur(ui.glassBlur + 8)}>
                    <Text style={[styles.stepTxt, { color: palette.text }]}>+</Text>
                  </Pressable>
                </View>
              </View>

              <View style={[styles.sliderRow, { marginTop: 10 }]}>
                <Text style={[styles.sliderLabel, { color: palette.text }]}>
                  Прозрачность: {Math.round(ui.glassAlpha * 100)}%
                </Text>
                <View style={styles.stepperRow}>
                  <Pressable
                    style={[styles.stepBtn, { backgroundColor: palette.surfaceAlt }]}
                    onPress={() => ui.setGlassAlpha(ui.glassAlpha - 0.08)}>
                    <Text style={[styles.stepTxt, { color: palette.text }]}>−</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.stepBtn, { backgroundColor: palette.surfaceAlt }]}
                    onPress={() => ui.setGlassAlpha(ui.glassAlpha + 0.08)}>
                    <Text style={[styles.stepTxt, { color: palette.text }]}>+</Text>
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Фон и обложка */}
            <Text style={[styles.section, { color: palette.text, marginTop: 20 }]}>
              Фон и обложка
            </Text>
            <View style={styles.row}>
              <Pressable
                style={[
                  styles.btn,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
                onPress={() => pickMedia('bg')}>
                <Text style={[styles.btnText, { color: palette.text }]}>Фон экрана</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.btn,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
                onPress={() => pickMedia('cover')}>
                <Text style={[styles.btnText, { color: palette.text }]}>Обложка</Text>
              </Pressable>
            </View>
            <Text style={[styles.meta, { color: palette.textMuted }]}>
              {backgroundUri ? 'Фон: установлен' : 'Фон: нет'} ·{' '}
              {coverUri ? 'Обложка: установлена' : 'Обложка: нет'}
            </Text>
            <Pressable style={styles.btnDanger} onPress={onResetLook}>
              <Text style={styles.btnDangerText}>Сбросить оформление</Text>
            </Pressable>
          </>
        ) : null}

        {activeTab === 'services' ? (
          <>
            <Text style={[styles.section, { color: palette.text }]}>
              Шлюз музыки (flow-mobile-gateway)
            </Text>
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              Укажите URL шлюза (http/https) и Bearer-секрет (`FLOW_MOBILE_GATEWAY_SECRET`).
            </Text>
            <Text style={[styles.label, { color: palette.textMuted }]}>URL шлюза</Text>
            <TextInput
              style={inputStyle}
              placeholder="http://192.168.1.5:3950"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardAppearance={palette.isLight ? 'light' : 'dark'}
              value={gatewayBase}
              onChangeText={setGatewayBase}
            />
            <Text style={[styles.label, { color: palette.textMuted }]}>Секрет шлюза</Text>
            <TextInput
              style={inputStyle}
              placeholder="FLOW_MOBILE_GATEWAY_SECRET"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              secureTextEntry
              value={gatewaySecret}
              onChangeText={setGatewaySecret}
            />

            <Text style={[styles.section, { color: palette.text, marginTop: 22 }]}>
              Токены источников
            </Text>
            <Text style={[styles.label, { color: palette.textMuted }]}>Spotify access token</Text>
            <TextInput
              style={inputStyle}
              placeholder="опционально"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              value={spotifyToken}
              onChangeText={setSpotifyToken}
            />

            <Text style={[styles.label, { color: palette.textMuted }]}>Яндекс OAuth</Text>
            <TextInput
              style={inputStyle}
              placeholder="OAuth токен Яндекс.Музыки"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              secureTextEntry
              value={yandexToken}
              onChangeText={setYandexToken}
            />
            <Pressable
              style={[
                styles.btnPrimary,
                { backgroundColor: palette.accent },
                busyY && styles.btnDisabled,
              ]}
              onPress={onValidateYandex}
              disabled={busyY}>
              {busyY ? (
                <ActivityIndicator color="#0a0a12" />
              ) : (
                <Text style={styles.btnPrimaryText}>Проверить Яндекс (через шлюз)</Text>
              )}
            </Pressable>
            {valYandexMsg ? (
              <Text style={[styles.smallMsg, { color: palette.textMuted }]}>{valYandexMsg}</Text>
            ) : null}
            {yandexValidated ? (
              <Text style={styles.okBadge}>Яндекс: проверен — поиск разрешён</Text>
            ) : null}

            <Text style={[styles.label, { color: palette.textMuted, marginTop: 12 }]}>
              VK access token
            </Text>
            <TextInput
              style={inputStyle}
              placeholder="Kate / vkhost…"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              secureTextEntry
              value={vkToken}
              onChangeText={setVkToken}
            />
            <Pressable
              style={[
                styles.btnPrimary,
                { backgroundColor: palette.accent },
                busyV && styles.btnDisabled,
              ]}
              onPress={onValidateVk}
              disabled={busyV}>
              {busyV ? (
                <ActivityIndicator color="#0a0a12" />
              ) : (
                <Text style={styles.btnPrimaryText}>Проверить VK (через шлюз)</Text>
              )}
            </Pressable>
            {valVkMsg ? (
              <Text style={[styles.smallMsg, { color: palette.textMuted }]}>{valVkMsg}</Text>
            ) : null}
            {vkValidated ? (
              <Text style={styles.okBadge}>VK: проверен — поиск разрешён</Text>
            ) : null}

            <Text style={[styles.label, { color: palette.textMuted, marginTop: 12 }]}>
              SoundCloud client_id (вручную)
            </Text>
            <TextInput
              style={inputStyle}
              placeholder="если пусто — шлюз вытащит автоматически"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              value={soundcloudClientId}
              onChangeText={setSoundcloudClientId}
            />
          </>
        ) : null}

        {activeTab === 'social' ? (
          <>
            <Text style={[styles.section, { color: palette.text }]}>
              Flow Social (комнаты / друзья)
            </Text>
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              База и FLOW_SOCIAL_SECRET. Проверка — GET …/flow-api/v1/profile-public/flow
            </Text>
            <Text style={[styles.label, { color: palette.textMuted }]}>URL сервера</Text>
            <TextInput
              style={inputStyle}
              placeholder="https://…:3847"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              value={localBase}
              onChangeText={setLocalBase}
            />
            <Text style={[styles.label, { color: palette.textMuted }]}>Токен (Bearer)</Text>
            <TextInput
              style={inputStyle}
              placeholder="FLOW_SOCIAL_SECRET"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              secureTextEntry
              value={localToken}
              onChangeText={setLocalToken}
            />
            <Pressable
              style={[
                styles.btnPrimary,
                { backgroundColor: palette.accent },
                validating && styles.btnDisabled,
              ]}
              onPress={onValidateSocial}
              disabled={validating}>
              {validating ? (
                <ActivityIndicator color="#0a0a12" />
              ) : (
                <Text style={styles.btnPrimaryText}>Проверить Flow Social</Text>
              )}
            </Pressable>
            {validateMsg ? (
              <Text style={[styles.smallMsg, { color: palette.textMuted }]}>{validateMsg}</Text>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 18 },
  screenTitle: { fontWeight: '800', marginBottom: 12 },
  segBar: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    marginBottom: 14,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
  },
  segTxt: { fontSize: 12.5, fontWeight: '700' },
  scroll: { flex: 1 },
  section: { fontSize: 16, fontWeight: '800', marginBottom: 8 },
  hint: { fontSize: 12.5, lineHeight: 18, marginBottom: 10 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  themeCard: {
    width: '47%',
    borderRadius: 18,
    padding: 10,
  },
  miniHeader: {
    height: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 5,
    marginBottom: 6,
  },
  miniDot: { width: 6, height: 6, borderRadius: 3 },
  miniLine: { height: 4, flex: 1, borderRadius: 2, opacity: 0.5 },
  miniCard: { height: 22, borderRadius: 8, marginBottom: 8 },
  themeLabel: { fontSize: 13, fontWeight: '700' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fontChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  fontChipTxt: { fontSize: 12.5, fontWeight: '700' },
  glassBox: {
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sliderLabel: { fontSize: 13, fontWeight: '600' },
  stepperRow: { flexDirection: 'row', gap: 8 },
  stepBtn: {
    width: 34,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTxt: { fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row', gap: 10 },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  btnText: { fontSize: 13.5, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 8, marginBottom: 10 },
  btnDanger: {
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(239,68,68,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
    alignItems: 'center',
  },
  btnDangerText: { color: '#fca5a5', fontSize: 13.5, fontWeight: '700' },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 5, marginTop: 8 },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 8,
  },
  btnPrimary: {
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  btnDisabled: { opacity: 0.6 },
  btnPrimaryText: { color: '#0a0a12', fontSize: 13.5, fontWeight: '800' },
  smallMsg: { fontSize: 12, marginTop: 6 },
  okBadge: { color: '#4ade80', fontSize: 12, fontWeight: '700', marginTop: 6 },
});
