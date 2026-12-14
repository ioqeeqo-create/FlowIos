# Flow iOS (FlowIos) — сводка для другой ИИ / разработчика

Коротко: **React Native 0.85**, **iOS-first**, клиент к **отдельному HTTP-шлюзу** `flow-mobile-gateway` (Node, не Electron). Репозиторий приложения: **https://github.com/ioqeeqo-create/FlowIos**. Шлюз: **https://github.com/ioqeeqo-create/flow-mobile-gateway**.

---

## Стек и версии

| Компонент | Версия / примечание |
|-----------|---------------------|
| React Native | 0.85.2 |
| React | 19.2.3 |
| TypeScript | ^5.8 |
| Node (engines) | >= 22.11 (для dev/CI) |
| Навигация | `@react-navigation/native`, bottom-tabs |
| Хранение настроек | `@react-native-async-storage/async-storage` |
| Плеер | `react-native-video` (скрытый `Video`, `playInBackground`, `playWhenInactive`) |
| Жесты | `react-native-gesture-handler` |
| Картинки настроек | `react-native-image-picker` |

---

## Структура репозитория (важные пути)

```
App.tsx                          # корень: провайдеры + RootTabs
index.js                         # RN entry
metro.config.js                  # watchFolders → packages/flow-api-client
package.json                     # @flow/api-client: file:./packages/flow-api-client
packages/flow-api-client/        # вендорнутый HTTP-клиент шлюза (копия из монорепо)
src/api/flowGateway.ts           # обёртки gatewaySearch / Resolve / Validate / probe
src/bootstrap/GatewayTokenWarmup.tsx  # после hydrate — probe (только __DEV__ логи)
src/context/FlowSettingsContext.tsx   # AsyncStorage ключи, hydrated, токены, gate-флаги
src/context/PlaybackContext.tsx       # current track, streamUrl, hidden Video
src/navigation/RootTabs.tsx      # 5 вкладок + MiniPlayer над tab bar
src/screens/HomeScreen.tsx       # «Моя волна», фон/обложка из настроек
src/screens/SearchScreen.tsx     # поиск через шлюз, resolve, gate + Alert на тап
src/screens/SettingsScreen.tsx # шлюз, токены, проверки, оформление, Flow Social поля
src/screens/PlaceholderScreen.tsx   # Библиотека / Соц. — заглушки
src/components/MiniPlayer.tsx
src/types/flowTrack.ts           # FlowTrack, SearchSource
src/constants/fontChoices.ts
ios/FlowIos/Info.plist           # ATS: NSAllowsArbitraryLoads true (HTTP к шлюзу), UIBackgroundModes audio, Photo library string
ios/FlowIos.xcworkspace          # сборка iOS
.github/workflows/ios-ipa-unsigned.yml   # CI: unsigned IPA (если есть в репо)
docs/ci-ios-ipa-unsigned.yml    # копия workflow + инструкции
IOS_IPA_GUIDE.md                 # деплой шлюза, IPA, GBox
```

**Bundle ID (iOS):** `com.flow.player`.  
**Android** пакет в проекте: `com.flow.player` (папка `android/app/src/main/java/com/flow/player/`).

**Иконка приложения:** `ios/FlowIos/Images.xcassets/AppIcon.appiconset/Contents.json` — слоты заданы, **файлов PNG с `filename` нет** → на устройстве дефолтная иконка шаблона, пока не добавят ассеты в Xcode.

---

## Внешний сервис: flow-mobile-gateway

Приложение **не** встраивает yt-dlp / Selenium. Все поиски/resolve идут на шлюз.

**Публичный эндпоинт:** `GET {baseUrl}/health` — **без** `Authorization`.

**Защищённые:** `POST {baseUrl}/mobile/v1/...` с заголовком  
`Authorization: Bearer <gatewaySecret>`  
и JSON-телом.

Маршруты (см. `flow-mobile-gateway/server/index.js`):

- `POST /mobile/v1/search` — тело: `{ q, source, tokens }`  
  `source`: hybrid | spotify | soundcloud | audius | yandex | vk | youtube  
  `tokens`: spotifyToken, yandexToken, vkToken, soundcloudClientId (строки).
- `POST /mobile/v1/resolve` — тело: `{ track, tokens }` для URL потока.
- `POST /mobile/v1/validate/yandex` — `{ token }`
- `POST /mobile/v1/validate/vk` — `{ token }`

Клиент: **`packages/flow-api-client/index.js`** — `createFlowGatewayClient`, `fetch`, нормализация `baseUrl` (если нет схемы — дописывается `http://`).

---

## Настройки (AsyncStorage ключи)

Определены в `FlowSettingsContext.tsx` (`K`):

| Ключ | Назначение |
|------|------------|
| `flow:appearance:bg` | URI фона |
| `flow:appearance:cover` | URI обложки в шапке |
| `flow:appearance:font` | id шрифта |
| `flow:account:apiBase` | URL Flow Social (отдельный бэкенд) |
| `flow:account:apiToken` | Bearer для Social |
| `flow:music:gatewayBase` | база URL шлюза **без** `/mobile/v1` |
| `flow:music:gatewaySecret` | секрет шлюза |
| `flow:music:spotify` | Spotify access token |
| `flow:music:yandex` | Яндекс OAuth |
| `flow:music:vk` | VK token |
| `flow:music:scClientId` | SoundCloud client_id вручную (опционально) |
| `flow:music:searchSource` | последний выбранный источник поиска |
| `flow:gate:yandexOk` | `'1'` если успешная проверка Яндекса через шлюз |
| `flow:gate:vkOk` | `'1'` если успешная проверка VK |

`hydrated === true` после первой загрузки из AsyncStorage.

---

## Логика «гейта» поиска (`SearchScreen`)

`gateReason` блокирует кнопку «Найти» и показывает текст:

1. Нет `gatewayBase` или `gatewaySecret`.
2. Вкладка **spotify** и пустой `spotifyToken`.
3. Вкладка **yandex**: пустой токен ИЛИ `!yandexValidated`.
4. Вкладка **vk**: пустой токен ИЛИ `!vkValidated`.

**Тап по треку** (`onPlay`): перед `gatewayResolve` — если `track.source === 'yandex'` и `!yandexValidated` → `Alert` «Нужен активный токен Яндекса»; аналогично VK. Иначе resolve → `playTrack(track, url)`.

Константа **`USE_MOCK_SEARCH`** в `SearchScreen.tsx` — если `true`, шлюз не вызывается (mock-список для вёрстки).

---

## Плеер

`PlaybackProvider` держит скрытый **`react-native-video`** с `uri: streamUrl`. Ошибки в `onError` пишутся в `error` контекста.  
`MiniPlayer` + таббар в `RootTabs` (`renderTabBar`: колонка MiniPlayer + `BottomTabBar`).

Нативно: `AppDelegate.swift` — **AVAudioSession** для фона (если правили в проекте; проверить актуальный файл в репо).

---

## CI / IPA

- Workflow: **iOS unsigned IPA** — `xcodebuild` без подписи, упаковка `Payload` → `FlowIos-unsigned.ipa`, артефакт **`FlowIos-unsigned-ipa`**.
- Подробности: `IOS_IPA_GUIDE.md`, дубль YAML: `docs/ci-ios-ipa-unsigned.yml`.
- Локально после `gh run download`: папка **`dist-ipa/`** в `.gitignore`.

---

## Известные UX / сеть

- **`Network request failed`** (RN `fetch`) — обычно нет TCP до хоста (фаервол VPS, порт, Wi‑Fi режет нестандартные порты, VPN). ATS для HTTP отключён глобально (`NSAllowsArbitraryLoads`).
- В поле шлюза нужен **публичный IP/домен VPS**, не `127.0.0.1` с телефона.

---

## Что намеренно не сделано / заглушки

- **Библиотека**, **Соц.** — `PlaceholderScreen`.
- **Моя волна** — UI без радио-API десктопа.
- Паритет с **Electron main.js** (Selenium VK, yt-dlp, импорт плейлистов и т.д.) **не** заявлен для этого клиента.

---

## Связанные репозитории

1. **FlowIos** — это приложение.  
2. **flow-mobile-gateway** — сервер Node (Express + `packages/flow-core` VK/Yandex внутри того репо).

Десктопный **`flow_fixed`** в этом клиенте **не** подключается как зависимость; только исторически копировали `flow-api-client` в `FlowIos/packages/`.
