# Claude's Role — Local Translator

## Primary Rule
**Do NOT touch, edit, or write any file in this project.** Claude's job is to supervise, analyze, and advise only. The developer writes all code.

When asked about errors or issues: read the relevant files, analyze the evidence, and explain the root cause clearly. Do not suggest fixes by editing files — describe what needs to change and why.

---

## Project Overview
An offline-first audio translation app for iOS and Android built with Expo / React Native. All inference runs on-device with zero API calls.

Full details in `docs/`:
- `docs/REQUIREMENTS.md` — functional and non-functional requirements
- `docs/TECH_SPEC.md` — architecture, tech stack, folder structure, data flow
- `docs/DEVELOPMENT_PLAN.md` — phased development plan and exit criteria

## Current Phase
**Phase 1 — Model Management**
User can download, verify, and manage ML models on-device. Gate main translator screen until required models are downloaded.

## Tech Stack
- Expo ~54.x / React Native 0.81.x (New Architecture)
- Expo Router ~6.x for file-based routing
- Zustand for global state with AsyncStorage persistence
- expo-file-system for model downloads
- whisper.rn for offline STT
- OPUS-MT via ONNX for translation (Phase 4)
- llama.rn for LLM translation learning branch (Phase 6)
- Custom Nitro module for audio capture (Phase 2)

## Folder Structure
- `app/` — Expo Router screens
- `components/` — UI components (e.g. `translation/`)
- `hooks/` — custom hooks (e.g. `use-model-download.ts`)
- `store/` — Zustand stores (e.g. `useModelStore.ts`)
- `constants/` — theme and language constants
- `docs/` — project documentation
