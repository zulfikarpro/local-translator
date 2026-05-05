# Development Plan — Local Translator

## Guiding Principles

- **One phase at a time** — do not move to the next phase until the current one works end-to-end
- **iOS first** — develop and validate on iOS, then port to Android
- **No model bundled** — always test the download flow, never shortcut by manually placing model files
- **Test on real device** — ML inference cannot be meaningfully tested on simulator/emulator
- **Commit often** — each working milestone is a commit; broken state never sits on main

---

## Phase 0 — Cleanup & Setup
**Goal**: Clean project foundation before any feature work

### Tasks
- [ ] Remove one lock file — keep `yarn.lock`, delete `package-lock.json`
- [ ] Remove all boilerplate screens (`explore.tsx`, `modal.tsx`, hello wave, parallax scroll)
- [ ] Remove unused components (`HelloWave`, `ParallaxScrollView`, `ExternalLink`, `Collapsible`)
- [ ] Create `docs/` folder with REQUIREMENTS.md, TECH_SPEC.md, DEVELOPMENT_PLAN.md
- [ ] Create folder structure: `modules/`, `features/`, update `components/`
- [ ] Add `expo-file-system` and `expo-speech` — these are safe, managed modules with no native complexity
- [ ] Set up Zustand for global state
- [ ] Create language constants file

### Exit Criteria
App builds and runs cleanly. No unused files. Folder structure matches the spec.

---

## Phase 1 — Model Management
**Goal**: User can download, verify, and manage ML models on-device

### Why first?
Every other feature depends on models being present. Building this first means you test
the full "cold start" experience early, and you won't be tempted to skip it later.

### Tasks
- [ ] Define `MODELS` registry with metadata (name, size, URL, checksum, language pairs)
- [ ] Build Zustand model store (tracks: not_downloaded | downloading | ready | error per model)
- [ ] Build `use-model-download` hook using `expo-file-system`
  - Download to `documentDirectory/models/`
  - Progress callback (0–100%)
  - SHA-256 checksum verify post-download
  - Persist state across app restarts
- [ ] Build model setup screen UI
  - List of models with download button + progress bar
  - Storage used indicator
  - Delete model option
- [ ] Gate main translator screen: redirect to model-setup if required models missing
- [ ] Test: kill app mid-download, reopen — download should resume or restart cleanly

### Exit Criteria
User opens app for first time → sees model download screen → downloads whisper-base → app
navigates to main screen. Model file is verified and stored locally.

---

## Phase 2 — Custom Nitro Audio Module
**Goal**: Record microphone audio as raw PCM buffer using a custom Nitro native module

### Learning focus: This is your Nitro/native module deep dive

### Tasks

#### Setup
- [ ] Install `react-native-nitro-modules`
- [ ] Read Nitro docs: HybridObject pattern, type spec generation
- [ ] Create `modules/audio-capture/` folder structure

#### iOS (Swift)
- [ ] Write `.nitro.ts` type spec for `AudioCaptureHybridObject`
- [ ] Generate C++ glue via Nitro codegen
- [ ] Implement `AudioCapture.swift` using `AVAudioEngine`
  - Request microphone permission
  - Install tap on input node
  - Downsample to 16kHz mono Float32 PCM
  - Collect into buffer
- [ ] Expose `startRecording()`, `stopRecording(): Promise<Float32Array>`, `hasPermission()`, `requestPermission()`
- [ ] Test on iOS device: record 5 seconds, inspect buffer in JS

#### Android (Kotlin)
- [ ] Implement `AudioCapture.kt` using `AudioRecord`
  - `ENCODING_PCM_FLOAT`, 16kHz, mono
  - Background thread read loop
- [ ] Test on Android device: same buffer output

#### JS Integration
- [ ] Build `useAudioCapture()` hook wrapping the Nitro module
- [ ] Handle permissions flow (show user-facing prompt if denied)
- [ ] Build `RecordButton` component (hold to record UI)

### Exit Criteria
Hold record button → audio captures → release → JS receives a Float32Array PCM buffer.
Works on both iOS and Android. Microphone permission is properly requested.

---

## Phase 3 — Speech-to-Text (Whisper)
**Goal**: Transcribe recorded audio to text offline

### Tasks
- [ ] Install `whisper.rn` — verify RN 0.81 compatibility first (check GitHub issues)
- [ ] Build `whisper-manager.ts`
  - Load model from file system path (from Phase 1)
  - Expose `transcribe(buffer: Float32Array, language?: string): Promise<TranscribeResult>`
  - Handle model not loaded error
- [ ] Build `use-whisper.ts` hook
- [ ] Wire into translation flow: buffer from Phase 2 → Whisper → text
- [ ] Display transcribed text in UI with source language detected
- [ ] Test all 3 languages: speak English, Chinese, Japanese
- [ ] Test edge cases: silence, background noise, very short clips

### Exit Criteria
Record English/Chinese/Japanese speech → transcribed text appears on screen correctly.
Language is auto-detected by Whisper. Runs fully offline.

---

## Phase 4 — Translation (OPUS-MT / ONNX)
**Goal**: Translate transcribed text using on-device OPUS-MT models

### Tasks
- [ ] Research `onnxruntime-react-native` New Architecture support — verify before installing
- [ ] Add OPUS-MT models to model registry (4 models: en↔zh, en↔ja)
- [ ] Build `opus-mt.ts` translation engine
  - Load ONNX model from file
  - Tokenize input text
  - Run inference
  - Decode output tokens to string
- [ ] Build `use-translator.ts` hook
  - Accepts: `{ text, sourceLang, targetLang }`
  - Returns: `{ translatedText, isLoading, error }`
- [ ] Build `LanguageSelector` component (source / target language picker)
- [ ] Build `TranslationCard` component (shows source + translated text side by side)
- [ ] Wire full pipeline: Record → STT → Translate → Display

### Exit Criteria
Full pipeline works: speak in one language, see transcription, see translation.
All 4 direction pairs work. Fully offline.

---

## Phase 5 — TTS Output
**Goal**: Read translated text aloud in the target language

### Tasks
- [ ] Build `use-tts.ts` hook wrapping `expo-speech`
  - Map internal language codes to locale strings (`zh` → `zh-Hans`, `ja` → `ja-JP`, `en` → `en-US`)
  - Auto-play translated text after translation completes
  - Expose `speak()`, `stop()`, `isSpeaking` state
- [ ] Add replay button to `TranslationCard`
- [ ] Add "disable auto-play" toggle in settings

### Exit Criteria
Translation completes → TTS automatically reads result aloud in correct language.
Replay button works. Works offline (device TTS, no internet needed).

---

## Phase 6 — LLM Integration (Learning Branch)
**Goal**: Swap OPUS-MT with a GGUF LLM via llama.rn to learn LLM mechanics

> This phase is explicitly a learning exercise, not a production improvement.
> Run it as a separate branch (`feature/llm-translation`), not on main.

### Tasks
- [ ] Install `llama.rn`
- [ ] Download Qwen2.5-0.5B-Instruct Q4_K_M GGUF (~400MB) from Hugging Face
- [ ] Build `llama-translator.ts`
  - Load GGUF model from file system
  - Build translation prompt: `"Translate to [lang]: [text]\nTranslation:"`
  - Run inference with `max_tokens: 200`, `temperature: 0.1`
  - Parse output (strip prompt echo if needed)
- [ ] A/B compare translation quality: OPUS-MT vs Qwen
- [ ] Document findings (speed, quality, memory usage) in a `NOTES.md`
- [ ] Learn: quantization levels (Q4 vs Q8), context window, temperature, system prompts

### Exit Criteria
LLM translation works end-to-end. You understand why OPUS-MT is better for this specific task
and you have hands-on experience with GGUF models and llama.rn.

---

## Phase 7 — Polish & Production Readiness
**Goal**: Prepare app for App Store / Play Store submission

### Tasks

#### UX
- [ ] Proper loading states for all async operations
- [ ] Empty states (no translation yet)
- [ ] Onboarding flow (language pair selection on first launch)
- [ ] Settings screen (TTS toggle, model management, language preferences)

#### Reliability
- [ ] Error boundary for ML inference crashes
- [ ] Memory management: unload models on app background, reload on foreground
- [ ] Handle microphone permission permanently denied state
- [ ] Handle insufficient storage for model download

#### App Store Requirements
- [ ] iOS `Info.plist`: `NSMicrophoneUsageDescription` with clear explanation
- [ ] Android `AndroidManifest.xml`: `RECORD_AUDIO` permission + description
- [ ] Privacy policy (required for microphone-accessing apps)
- [ ] App Store metadata: screenshots, description, privacy nutrition label

#### Performance
- [ ] Profile memory usage during full pipeline on iPhone 12 and a mid-range Android
- [ ] Optimize: consider lazy model loading (load Whisper only when needed)
- [ ] Test on low-storage device (model download + 500MB free space scenario)

#### Testing
- [ ] Manual test matrix: all 4 language pairs × iOS + Android
- [ ] Test offline mode (airplane mode)
- [ ] Test cold start (first install, no models)
- [ ] Test background/foreground cycling during recording

---

## Milestone Summary

| Phase | Deliverable | Key Learning |
|-------|-------------|-------------|
| 0 | Clean project | Project structure |
| 1 | Model download + management | File system, state management |
| 2 | Custom audio Nitro module | Nitro, JSI, Swift, Kotlin |
| 3 | Offline STT | whisper.rn, ML model loading |
| 4 | Offline translation | ONNX runtime, OPUS-MT tokenization |
| 5 | TTS output | expo-speech, locale handling |
| 6 | LLM branch | GGUF, llama.rn, prompt engineering |
| 7 | Production polish | App Store submission, memory management |

---

## Recommended Development Environment

- **Primary test device**: iPhone (real device, not simulator) — Core ML models run on simulator but with no acceleration
- **Secondary test device**: Android physical device (mid-range preferred, not flagship)
- **Xcode**: Required for iOS native module development
- **Android Studio**: Required for Android native module development
- **Tools**: `yarn`, Expo CLI, EAS Build (for production builds with native modules)

> Note: Once you add the Nitro module (Phase 2), you can no longer use Expo Go for testing.
> You will need to run `eas build --profile development` or `expo run:ios` / `expo run:android`.
> Plan for this transition at the start of Phase 2.
