# Technical Specification — Local Translator

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        React Native UI                       │
│         (Expo Router + React 19 + New Architecture)          │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                    Feature Layer                             │
│   AudioCapture │ WhisperSTT │ Translator │ TTSOutput        │
└──────┬─────────────────┬──────────────┬──────────────────────┘
       │                 │              │
┌──────▼──────┐  ┌───────▼──────┐  ┌───▼──────────────────────┐
│  Nitro      │  │  whisper.rn  │  │  llama.rn / OPUS-MT      │
│  Audio      │  │  (whisper.   │  │  (on-device translation   │
│  Module     │  │   cpp)       │  │   model via GGUF/ONNX)   │
│  (Custom)   │  └──────────────┘  └──────────────────────────┘
└──────┬──────┘
       │
┌──────▼──────────────────────────────────────────────────────┐
│              Native Layer (Swift / Kotlin)                   │
│   AVAudioEngine (iOS)  │  AudioRecord (Android)             │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Technology Stack

### 2.1 Core Framework

| Layer | Technology | Version | Why |
|-------|-----------|---------|-----|
| Framework | Expo | ~54.x | Managed workflow, easy native builds |
| React Native | RN | 0.81.x | New Architecture (required for Nitro) |
| React | React | 19.x | Concurrent features, compiler |
| Routing | Expo Router | ~6.x | File-based, already configured |
| Language | TypeScript | ~5.9.x | Type safety |

### 2.2 Audio Input — Custom Nitro Module

| Item | Detail |
|------|--------|
| Library | `react-native-nitro-modules` |
| iOS Native | `AVAudioEngine` + `AVAudioSession` |
| Android Native | `AudioRecord` API |
| Output | PCM audio buffer (16kHz, 16-bit, mono) — required by Whisper |
| Pattern | Hybrid Object exposing `startRecording()`, `stopRecording()`, `onAudioData(callback)` |
| Learning goal | Understand JSI, Nitro HybridObject, Swift/Kotlin bindings |

**Why a custom module instead of expo-av:**
Whisper requires raw PCM audio at 16kHz. `expo-av` records to a file (AAC/WAV), not a streaming buffer.
A custom Nitro module streams raw PCM chunks directly to Whisper, which is more accurate and faster.

### 2.3 Speech-to-Text

| Item | Detail |
|------|--------|
| Library | `whisper.rn` |
| Underlying engine | `whisper.cpp` (OpenAI Whisper C++ port) |
| Model — default | `whisper-base` (~74MB) |
| Model — fast/small | `whisper-tiny` (~39MB) — for lower-end devices |
| Supported languages | `en`, `zh`, `ja` |
| Model format | Core ML (iOS), GGML (Android) |
| Model storage | Local file system via `expo-file-system` |

### 2.4 Translation Model

**Recommended approach: two-phase**

#### Phase 1 (Ship fast, best quality)
| Item | Detail |
|------|--------|
| Library | OPUS-MT via ONNX Runtime React Native |
| Models needed | `opus-mt-en-zh` (~300MB), `opus-mt-zh-en` (~300MB), `opus-mt-en-jap` (~300MB), `opus-mt-jap-en` (~300MB) |
| Total model storage | ~1.2GB for all 4 pairs (user downloads what they need) |
| Format | ONNX |
| Quality | Purpose-built for translation, best accuracy for these pairs |

#### Phase 2 (LLM learning branch)
| Item | Detail |
|------|--------|
| Library | `llama.rn` |
| Model | Qwen2.5-0.5B-Instruct (Q4_K_M, ~400MB) |
| Format | GGUF |
| Quality | Decent for short translation prompts |
| Purpose | Learning LLM inference, quantization, prompt engineering |
| Prompt template | `Translate the following to [TARGET_LANG]. Output only the translation, no explanation:\n[TEXT]` |

### 2.5 Text-to-Speech

| Item | Detail |
|------|--------|
| Library | `expo-speech` |
| Engine | Device native TTS (offline, built-in) |
| iOS locales | `zh-Hans` (Chinese), `ja-JP` (Japanese), `en-US` (English) |
| Android locales | Same locale codes |
| Dependency | None — uses OS TTS engine |

### 2.6 Model & File Management

| Item | Detail |
|------|--------|
| Library | `expo-file-system` |
| Storage location | `FileSystem.documentDirectory` + `/models/` subdirectory |
| Download | `FileSystem.downloadAsync()` with progress callback |
| Integrity check | SHA-256 checksum verification post-download |
| State management | Zustand or React Context — tracks which models are downloaded |

### 2.7 State Management

| Scope | Solution |
|-------|---------|
| Global app state (models loaded, language selection) | Zustand (lightweight, no boilerplate) |
| Translation session state | React `useState` / `useReducer` local to screen |
| Persisted preferences | `expo-secure-store` or `@react-native-async-storage/async-storage` |

---

## 3. Data Flow

### 3.1 Translation Session

```
User holds Record button
        │
        ▼
Nitro AudioModule.startRecording()
  → AVAudioEngine / AudioRecord starts
  → PCM chunks streamed to JS buffer
        │
User releases button
        │
        ▼
Nitro AudioModule.stopRecording()
  → Returns full PCM buffer
        │
        ▼
whisper.rn.transcribe(buffer, { language: 'auto' | 'en' | 'zh' | 'ja' })
  → Returns: { text: string, language: string }
        │
        ▼
TranslationEngine.translate(text, sourceLang, targetLang)
  → OPUS-MT (ONNX) or llama.rn inference
  → Returns: translatedText: string
        │
        ▼
UI displays source text + translated text
        │
        ▼
expo-speech.speak(translatedText, { language: targetLocale })
```

### 3.2 First Launch / Model Download

```
App launch
        │
        ▼
Check models directory → models missing?
        │
       YES
        │
        ▼
Navigate to /model-setup screen
  → Show required models + sizes
  → User selects language pairs to download
  → FileSystem.downloadAsync() with progress
  → SHA-256 verify
  → Mark model as ready in persisted state
        │
        ▼
Navigate to /translator (main screen)
```

---

## 4. Folder Structure (Proposed)

```
local-translator/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx           # Translator main screen
│   │   └── settings.tsx        # Settings screen
│   ├── model-setup.tsx         # First-launch model download
│   └── _layout.tsx
├── modules/
│   └── audio-capture/          # Custom Nitro module
│       ├── index.ts            # JS API surface
│       ├── ios/
│       │   ├── AudioCapture.swift
│       │   └── AudioCapture.nitro.ts   # Type spec
│       └── android/
│           └── AudioCapture.kt
├── features/
│   ├── stt/
│   │   ├── use-whisper.ts      # Whisper hook
│   │   └── whisper-manager.ts  # Model load/unload
│   ├── translation/
│   │   ├── use-translator.ts   # Translation hook
│   │   ├── opus-mt.ts          # OPUS-MT via ONNX
│   │   └── llama-translator.ts # LLM via llama.rn (phase 2)
│   ├── tts/
│   │   └── use-tts.ts          # expo-speech wrapper
│   └── models/
│       ├── model-registry.ts   # Model metadata (URLs, sizes, checksums)
│       ├── model-store.ts      # Zustand store for model state
│       └── use-model-download.ts
├── components/
│   ├── record-button.tsx
│   ├── language-selector.tsx
│   ├── translation-card.tsx
│   └── model-download-item.tsx
├── constants/
│   └── languages.ts            # Language configs, locales, model mappings
├── hooks/
│   └── (existing hooks)
└── docs/
    ├── REQUIREMENTS.md
    ├── TECH_SPEC.md
    └── DEVELOPMENT_PLAN.md
```

---

## 5. Native Module Design — Nitro Audio Capture

This is the core learning exercise. Here is what the module interface looks like:

### TypeScript API (what JS sees)
```typescript
// modules/audio-capture/index.ts
interface AudioCaptureHybridObject extends HybridObject {
  // Start recording, streams PCM chunks via callback
  startRecording(sampleRate: number): void

  // Stop recording and return the complete PCM buffer
  stopRecording(): Promise<Float32Array>

  // Permission check
  hasPermission(): Promise<boolean>
  requestPermission(): Promise<boolean>
}
```

### What you write in Swift (iOS)
- `AVAudioEngine` tap on input node
- Convert to 16kHz mono Float32 PCM
- Expose as Nitro HybridObject

### What you write in Kotlin (Android)
- `AudioRecord` with `ENCODING_PCM_FLOAT`
- Read loop on background thread
- Same interface exposed via Nitro

### Why this is the right learning path
- You write real native code (Swift + Kotlin)
- You see how JSI bridge works vs the old bridge
- The Nitro type spec file (`.nitro.ts`) auto-generates the C++ glue — you learn what the framework handles for you vs what you own

---

## 6. Model Registry (Planned)

```typescript
// constants/model-registry.ts

export const MODELS = {
  whisper_tiny: {
    id: 'whisper_tiny',
    name: 'Whisper Tiny',
    size_mb: 39,
    url: '...huggingface.co/...',
    checksum: 'sha256:...',
    required_for: ['en', 'zh', 'ja'],
  },
  whisper_base: {
    id: 'whisper_base',
    name: 'Whisper Base',
    size_mb: 74,
    url: '...',
    checksum: 'sha256:...',
    required_for: ['en', 'zh', 'ja'],
  },
  opus_en_zh: {
    id: 'opus_en_zh',
    name: 'English → Chinese',
    size_mb: 300,
    url: '...',
    checksum: 'sha256:...',
    required_for: ['en→zh'],
  },
  // ... etc
}
```

---

## 7. Key Technical Risks

| Risk | Severity | Mitigation |
|------|----------|-----------|
| whisper.rn compatibility with RN 0.81 | High | Pin to tested version, check GitHub issues before installing |
| ONNX Runtime RN availability | Medium | Verify `onnxruntime-react-native` supports New Architecture before committing |
| Nitro audio module complexity (first time) | High | Build iOS first, Android second — one platform at a time |
| Model memory pressure on Android | Medium | Unload models when app backgrounds, test on low-RAM device |
| App Store review (microphone + model download) | Low | Privacy description in Info.plist, no suspicious network calls |
| Qwen/llama.rn translation quality | Medium | This is expected — Phase 2 is a learning exercise, not production |

---

## 8. Dependencies to Add

```json
{
  "dependencies": {
    "react-native-nitro-modules": "latest",
    "whisper.rn": "latest",
    "onnxruntime-react-native": "latest",
    "llama.rn": "latest",
    "expo-file-system": "latest",
    "expo-speech": "latest",
    "expo-secure-store": "latest",
    "zustand": "^5.x"
  }
}
```

> Before installing, verify each package's New Architecture support and RN 0.81 compatibility.
> Do not install all at once — add one per phase and test.
