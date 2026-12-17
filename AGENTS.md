# Agent Context — MyNaksh React Native Experience Orchestration Platform

This file provides essential architectural context, invariants, and conventions for AI coding agents working in this repository.

## 1. Project Purpose

MyNaksh is a simplified **AI Experience Orchestration Platform** built with **React Native 0.89.1**, **React 19.3**, and **TypeScript 6**.
Multiple independent AI experiences (Tarot, Gemstone, Consultation, and future experiences like Panchang) are registered, version-resolved, lifecycle-tracked, and rendered through a common `ExperienceRuntime` without coupling the core platform to any experience's domain logic.

---

## 2. Folder Map & Naming Invariants

> **Important:** Preserve the existing directory names exactly — do **not** rename `src/core/registery/` or `src/experience/`.

```text
App.tsx                                           # Root entry re-exporting src/app/App.tsx
src/
  app/
    App.tsx                                       # One-time experience registration + SafeAreaProvider
    ExperienceDashboard.tsx                       # Loads backend definitions, renders status summary + runtimes
  core/
    types/experience.types.ts                     # Shared contracts: Status, Definition, Props, Module, ResolutionResult
    registery/ExperienceRegistry.ts               # Map-backed registry keyed by "<id>@<version>" (rejects duplicates)
    resolver/VersionResolver.ts                   # Exact (id, version) resolver (no silent fallback)
    lifecycle/ExperienceLifecycle.ts              # Lifecycle FSM + transition guards + status badge metadata
    runtime/
      ExperienceRuntime.tsx                       # Main orchestration wrapper per ExperienceDefinition
      ExperienceRenderer.tsx                      # Pure delegation bridge to resolved component
      ExperienceErrorBoundary.tsx                 # Per-experience synchronous render crash boundary + remount
  experience/
    tarot/
      v1/ (index.ts, TarotExperience.tsx, tarot.api.ts, tarot.types.ts)
      v2/ (index.ts, TarotExperienceV2.tsx)       # Minimal v2 demonstrating version coexistence
    gemstone/
      v1/ (index.ts, GemstoneExperience.tsx, gemstone.api.ts, gemstone.types.ts)
    consultation/
      v1/ (index.ts, ConsultationExperience.tsx, consultation.api.ts, consultation.types.ts)
  registration/
    registerExperiences.ts                        # Explicit registration wiring + one-time init guard
  services/
    mockBackend.ts                                # Async mock backend returning ExperienceDefinition[]
__tests__/
  App.test.tsx
  ExperienceRegistry.test.ts
  VersionResolver.test.ts
  ExperienceRuntime.test.tsx
```

---

## 3. Core Architectural Invariants (Do Not Violate)

1. **Zero Domain Leakage in Core:**
   - Nothing under `src/core/*`, `src/app/*`, or `src/services/*` may import from `src/experience/*` (only `src/registration/registerExperiences.ts` imports experience registration functions).
   - `ExperienceRuntime` and `ExperienceRenderer` treat `definition.config` as opaque `Record<string, unknown>` and never inspect experience-specific keys.
2. **Experience Ownership:**
   - Each experience owns its strongly typed config interface, runtime validation of unknown backend config, API calls, local state, and UI.
   - Invalid config must fail gracefully inside the experience (report `'failed'` via `onStatusChange` and render an error box — never crash the host).
3. **Explicit Registration Only:**
   - Every experience version exports a `register<Name>V<N>(registry = experienceRegistry)` function.
   - Registration runs once at startup via `initializeExperienceRegistry()` in `src/app/App.tsx`, never inside React render loops and never via implicit module side effects.
   - Duplicate registration for the same `<id>@<version>` must throw `DuplicateExperienceRegistrationError`.
4. **Strict Versioning:**
   - `VersionResolver` performs exact `(id, version)` lookups.
   - Never silently fall back from an unsupported version (e.g. `tarot@v3`) to an older registered version (`tarot@v2`/`v1`). Distinguish `UNSUPPORTED_VERSION` vs `UNKNOWN_EXPERIENCE`.
5. **Lifecycle FSM (`src/core/lifecycle/ExperienceLifecycle.ts`):**
   - States: `'initializing' | 'loading' | 'ready' | 'completed' | 'failed'`.
   - `failed` is reachable from any active state; retry transitions `failed -> loading`.
   - Invalid transitions (e.g. `initializing -> completed`, `ready -> initializing`, `failed -> ready`) are blocked by `transitionStatus`.
   - Beware React effect ordering in `ExperienceRuntime`: child `useEffect` / `componentDidCatch` runs before parent `useEffect` on mount, so status resets only happen when `(instanceKey, resolution.ok)` actually changes after mount.
6. **Two-Layer Failure Isolation:**
   - **Async API errors:** Handled inside each experience via `try/catch` (Error Boundaries do not catch rejected promises or event handlers). Always guard async completions with mounted/cancellation refs to avoid state updates after unmount.
   - **Synchronous render crashes:** Caught per experience by `ExperienceErrorBoundary` so sibling experiences stay functional.
7. **Minimal Dependencies & Security:**
   - React Native + TypeScript only; avoid adding unnecessary third-party libraries (no Redux, no dynamic `eval` / remote JS execution).

---

## 4. How to Add a New Experience (e.g., `panchang@v1`)

1. Create `src/experience/<name>/v1/` with `<name>.types.ts` (config schema + validator), `<name>.api.ts`, `<Name>Experience.tsx`, and `index.ts` exporting `register<Name>V1`.
2. Call `register<Name>V1(registry)` inside `registerAllExperiences` in `src/registration/registerExperiences.ts`.
3. Add a definition entry in `src/services/mockBackend.ts` (or backend payload) with `{ experience, version, entryPoint, enabled, config }`.
4. Do **not** modify `ExperienceRuntime`, `ExperienceRegistry`, `VersionResolver`, or `ExperienceDashboard`.

---

## 5. Verification Commands & Environment Notes

- **TypeScript check:**
  ```bash
  npx tsc --noEmit
  ```
  *(Note: `tsconfig.json` excludes `**/build` so generated Xcode files in `ios/build/` are skipped. In React Native 0.89, `<StatusBar>` does not accept `backgroundColor`.)*
- **ESLint (source & tests):**
  ```bash
  npx eslint src __tests__ App.tsx
  ```
- **Jest tests:**
  ```bash
  npm test -- --watchAll=false
  ```
  *(In restricted sandboxes where `browserslist` cannot stat parent directories above the workspace, prefix with `BROWSERSLIST="defaults"`.)*
- **Metro JS bundle check:**
  ```bash
  npx react-native bundle --platform ios --dev true --entry-file index.js --bundle-output /tmp/verify.jsbundle
  ```

### Expected Default App Behavior
On initial load (`Default Feed` scenario in `ExperienceDashboard`):
- `tarot@v1` -> **Ready** (tapping **Draw Cards** draws mock cards and transitions to **Completed**)
- `gemstone@v1` -> **Failed** (`Failed - Unable to fetch recommendations` on attempt #1; tapping **Retry Recommendations** recovers independently to **Ready**)
- `consultation@v1` -> **Ready** (tapping **Book Consultation** shows confirmation and transitions to **Completed**)

The dashboard header also provides a **Versioning & Edge Cases** toggle to inspect `tarot@v1` + `tarot@v2` coexistence, unsupported `tarot@v3`, unknown `panchang@v1`, and disabled `consultation@v1` live.
