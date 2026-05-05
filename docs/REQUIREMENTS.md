# Requirements — Local Translator

## Overview

An offline-first audio translation app for iOS and Android built with Expo / React Native.
Translates speech in real-time between English, Mandarin Chinese (Simplified), and Japanese
with zero API calls — all inference runs on-device.

---

## 1. Functional Requirements

### 1.1 Language Support

| ID | Requirement |
|----|-------------|
| F-01 | App MUST support English ↔ Mandarin Chinese (Simplified) translation |
| F-02 | App MUST support English ↔ Japanese translation |
| F-03 | App MUST detect spoken language automatically (auto-detect mode) |
| F-04 | App MUST allow user to manually select source and target language |
| F-05 | App MUST use Simplified Chinese (`zh-Hans`) as the Chinese variant |
| F-06 | Cantonese, Hokkien, Hakka, and Traditional Chinese are explicitly out of scope for v1 |

### 1.2 Audio Input

| ID | Requirement |
|----|-------------|
| F-10 | App MUST record microphone audio via a native module |
| F-11 | App MUST request microphone permission before recording |
| F-12 | App MUST show a clear recording state indicator (idle / recording / processing) |
| F-13 | App MUST support push-to-talk (hold button to record) |
| F-14 | App SHOULD support tap-to-start / tap-to-stop recording as an alternative mode |
| F-15 | App MUST stop recording and begin processing when the user releases/stops |

### 1.3 Speech-to-Text

| ID | Requirement |
|----|-------------|
| F-20 | App MUST transcribe audio to text fully offline using Whisper |
| F-21 | App MUST display the transcribed source text before showing the translation |
| F-22 | App MUST support Whisper language codes: `en`, `zh`, `ja` |
| F-23 | App SHOULD use `whisper-base` model as the default (balance of size and accuracy) |
| F-24 | App MUST handle transcription failure gracefully with a user-facing error message |

### 1.4 Translation

| ID | Requirement |
|----|-------------|
| F-30 | App MUST translate transcribed text fully offline |
| F-31 | App MUST display translated text clearly after transcription |
| F-32 | App MUST support all 4 translation directions: en→zh, zh→en, en→ja, ja→en |
| F-33 | App SHOULD show a processing indicator while translation is running |

### 1.5 Text-to-Speech Output

| ID | Requirement |
|----|-------------|
| F-40 | App MUST read translated text aloud using device TTS |
| F-41 | App MUST use the correct locale for TTS: `zh-Hans` for Chinese, `ja-JP` for Japanese, `en-US` for English |
| F-42 | App MUST provide a replay button to re-trigger TTS without re-translating |
| F-43 | App SHOULD allow user to disable auto-play TTS in settings |

### 1.6 Model Management

| ID | Requirement |
|----|-------------|
| F-50 | Models MUST NOT be bundled in the app binary |
| F-51 | App MUST provide a model download screen on first launch |
| F-52 | App MUST show download progress (percentage + file size) per model |
| F-53 | App MUST verify model file integrity after download (checksum) |
| F-54 | App MUST allow user to delete downloaded models to free storage |
| F-55 | App MUST show total storage used by models |
| F-56 | App MUST not proceed to translator screen until required models are downloaded |

### 1.7 History (v1 optional)

| ID | Requirement |
|----|-------------|
| F-60 | App SHOULD store recent translations locally (last 50 entries) |
| F-61 | App SHOULD allow user to copy translated text to clipboard |
| F-62 | App SHOULD allow user to clear translation history |

---

## 2. Non-Functional Requirements

### 2.1 Performance

| ID | Requirement |
|----|-------------|
| NF-01 | STT (Whisper) MUST complete transcription within 5 seconds for a 10-second audio clip on a mid-range device |
| NF-02 | Translation MUST complete within 10 seconds on a mid-range device (e.g. iPhone 12, Pixel 6) |
| NF-03 | App MUST NOT crash when models are being loaded into memory |
| NF-04 | App MUST release model memory when sent to background for more than 60 seconds |

### 2.2 Offline

| ID | Requirement |
|----|-------------|
| NF-10 | All translation functionality MUST work with no internet connection |
| NF-11 | Model download is the ONLY operation that requires internet |
| NF-12 | App MUST detect offline state and show a warning if model download is attempted without internet |

### 2.3 Privacy

| ID | Requirement |
|----|-------------|
| NF-20 | No audio data MUST ever leave the device |
| NF-21 | No transcribed text MUST ever be sent to any external server |
| NF-22 | App MUST declare microphone usage in iOS `Info.plist` and Android `AndroidManifest.xml` with accurate descriptions |

### 2.4 Platform

| ID | Requirement |
|----|-------------|
| NF-30 | App MUST support iOS 16 and above |
| NF-31 | App MUST support Android API level 26 (Android 8.0) and above |
| NF-32 | Web platform is explicitly out of scope (on-device ML cannot run in browser) |

### 2.5 Accessibility

| ID | Requirement |
|----|-------------|
| NF-40 | All interactive elements MUST have accessible labels |
| NF-41 | App MUST support Dynamic Type (iOS) and font scaling (Android) |

---

## 3. Constraints

- **No external API calls** for any translation or STT functionality
- **No subscription or payment** required to use core features
- **No user accounts** required
- **App Store compliance**: models downloaded post-install, not bundled
- **Single developer**: scope must be achievable solo

---

## 4. Out of Scope (v1)

- Cantonese, Hokkien, Hakka, Teochew speech recognition
- Traditional Chinese
- Real-time streaming translation (word-by-word)
- Cross-device sync
- Web platform support
- Camera / image-based translation (OCR)
