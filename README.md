# MyNaksh — React Native Experience Orchestration Platform

## 1. Project Overview

This repository implements a simplified **AI Experience Orchestration Platform** for MyNaksh in React Native and TypeScript.

As MyNaksh expands from astrology into a multi-team AI personal intelligence platform (Tarot, Gemstone Recommendations, Astrologer Consultations, Panchang, Remedies, Reports, etc.), product teams need to build, version, and ship independent experiences without repeatedly modifying the core application shell.

This platform separates the **Core Experience Runtime** from **Independent Experience Modules**, enabling:

- Explicit experience registration with duplicate protection.
- Strict versioned routing (`tarot@v1`, `tarot@v2`) with zero silent fallback.
- Backend-driven configuration where each experience owns its own schema validation.
- Common lifecycle orchestration with independent per-experience state.
- Two-layer failure isolation (asynchronous API failure handling + React Error Boundaries).

---

## 2. Architecture Diagram

```text
Mock Backend Configuration (src/services/mockBackend.ts)
        │  ExperienceDefinition[] (id, version, entryPoint, enabled, opaque config)
        ▼
Experience Dashboard (src/app/ExperienceDashboard.tsx)
        │  Renders live lifecycle overview + mounts one Runtime per definition
        ▼
Experience Runtime (src/core/runtime/ExperienceRuntime.tsx)
        ├── Checks `definition.enabled` (disabled -> renders nothing)
        ├── Resolves exact module via Version Resolver ──► Experience Registry (Map<"id@version", Module>)
        ├── Tracks validated lifecycle state machine (src/core/lifecycle/ExperienceLifecycle.ts)
        └── Isolates render crashes via ExperienceErrorBoundary
                │
                ▼
        Experience Renderer (src/core/runtime/ExperienceRenderer.tsx)
                │  Passes opaque `config` + `onStatusChange`
                ▼
        ┌───────────────────┬─────────────────────┬───────────────────────┐
        │   Tarot (v1/v2)   │    Gemstone (v1)    │   Consultation (v1)   │
        │  - tarot.types.ts │  - gemstone.types   │  - consultation.types │
        │  - tarot.api.ts   │  - gemstone.api.ts  │  - consultation.api   │
        │  - Local State/UI │  - Local State/UI   │  - Local State/UI     │
        └───────────────────┴─────────────────────┴───────────────────────┘
```

### Repository Structure

```text
src/
  app/
    App.tsx                           # One-time registration bootstrap + SafeAreaProvider
    ExperienceDashboard.tsx           # Fetches definitions, renders status summary + runtimes
  core/
    types/
      experience.types.ts             # Shared core contracts (Status, Definition, Props, Module)
    registery/
      ExperienceRegistry.ts           # Map-backed registry ("id@version"), rejects duplicates
    resolver/
      VersionResolver.ts              # Exact (id, version) resolution, distinguishes unknown vs unsupported
    lifecycle/
      ExperienceLifecycle.ts          # Finite state machine & transition guard + status metadata
    runtime/
      ExperienceRuntime.tsx           # Main orchestration layer per experience
      ExperienceRenderer.tsx          # Pure delegation bridge to resolved component
      ExperienceErrorBoundary.tsx     # Per-experience synchronous render crash isolation + remount
  experience/
    tarot/
      v1/ (index.ts, TarotExperience.tsx, tarot.api.ts, tarot.types.ts)
      v2/ (index.ts, TarotExperienceV2.tsx)
    gemstone/
      v1/ (index.ts, GemstoneExperience.tsx, gemstone.api.ts, gemstone.types.ts)
    consultation/
      v1/ (index.ts, ConsultationExperience.tsx, consultation.api.ts, consultation.types.ts)
  registration/
    registerExperiences.ts            # Explicit one-time registration of all experience modules
  services/
    mockBackend.ts                    # Mock async backend returning typed ExperienceDefinitions
```

---

## 3. Experience Runtime Responsibilities

`ExperienceRuntime` (`src/core/runtime/ExperienceRuntime.tsx`) is the single orchestration boundary for each backend-defined experience:

**Owns:**
1. Evaluating `definition.enabled` (disabled experiences render `null`).
2. Resolving the exact `(experience, version)` via `VersionResolver`.
3. Rendering graceful fallbacks for unknown experience IDs and unsupported versions.
4. Managing the experience's lifecycle status through `transitionStatus(...)` and reporting status up to the dashboard.
5. Wrapping `ExperienceRenderer` in `ExperienceErrorBoundary` for rendering crash isolation.
6. Passing the opaque `definition.config` straight through to the resolved module.

**Strictly Does NOT:**
- Import or reference any individual experience implementation.
- Interpret `deck`, `maxCards`, `recommendationMode`, `mode`, or any domain-specific config key.
- Execute experience-specific API requests or hold domain business logic.

---

## 4. Registry and Registration Approach

### Registry (`src/core/registery/ExperienceRegistry.ts`)
- Backed by `Map<ExperienceKey, ExperienceModule>` keyed by `${id}@${version}` (e.g., `tarot@v1`, `tarot@v2`, `gemstone@v1`, `consultation@v1`).
- Enforces non-empty IDs/versions and valid component references (`InvalidExperienceModuleError`).
- Strictly rejects duplicate registrations (`DuplicateExperienceRegistrationError`) to surface accidental collisions early.
- Exposes safe read-only lookups (`resolve`, `has`, `hasExperience`, `getVersions`, `getAll`) with zero business logic.
- Exported as both a class (`ExperienceRegistry` for isolated unit tests) and a default singleton (`experienceRegistry`).

### Explicit Registration (`src/registration/registerExperiences.ts`)
- Each experience exports a dedicated registration function (`registerTarotV1`, `registerTarotV2`, `registerGemstoneV1`, `registerConsultationV1`).
- `initializeExperienceRegistry()` is called once at application startup in `src/app/App.tsx` before the dashboard renders, guarded against duplicate bootstrap calls across React re-renders or StrictMode.
- **Why explicit registration over import side effects?** Side-effect imports make module initialization order implicit, complicate tree-shaking/bundling, and make test isolation brittle. Explicit registration makes the boot graph obvious and injectable.

---

## 5. Module Boundaries

| Layer | Owns | Forbidden From |
| --- | --- | --- |
| **Core Platform (`src/core/*`)** | Shared TS contracts, registry, version resolver, lifecycle FSM, runtime orchestration, error boundary | Importing anything from `src/experience/*` or parsing domain config |
| **Experience Modules (`src/experience/<name>/<version>/*`)** | Strongly typed config schema + runtime validation, domain API layer, local React state, UI, explicit `register*` function | Importing sibling experiences or mutating global dashboard state |
| **Registration (`src/registration/*`)** | Wiring experience registration functions into `ExperienceRegistry` at startup | Business logic or rendering |
| **Services (`src/services/*`)** | Fetching typed backend `ExperienceDefinition` payloads | Domain logic or experience component references |
| **App Shell (`src/app/*`)** | Bootstrapping registration and rendering `ExperienceDashboard` | Experience-specific conditionals or API calls |

---

## 6. Configuration Flow

1. `mockBackend.ts` delivers backend payloads matching `ExperienceDefinition`, where `config` is intentionally typed as `Record<string, unknown>`.
2. `ExperienceDashboard` passes each `ExperienceDefinition` to `ExperienceRuntime`.
3. `ExperienceRuntime` and `ExperienceRenderer` forward `definition.config` verbatim without inspecting a single key.
4. Inside each experience (`validateTarotConfig`, `validateGemstoneConfig`, `validateConsultationConfig`), the experience validates the unknown payload into its own strongly typed interface (`TarotConfig`, `GemstoneConfig`, `ConsultationConfig`).
5. If backend config is malformed or missing required fields, the experience safely transitions its lifecycle to `failed` and displays a self-contained configuration error instead of throwing.

---

## 7. Versioning Strategy

- Every module registers with an explicit version string (`tarot@v1`, `tarot@v2`).
- `VersionResolver` performs **exact** `(experience, version)` matching:
  - `tarot / v1` -> resolves `tarot@v1` (`TarotExperience`)
  - `tarot / v2` -> resolves `tarot@v2` (`TarotExperienceV2`)
  - `tarot / v3` -> returns `{ ok: false, reason: 'UNSUPPORTED_VERSION', availableVersions: ['v1', 'v2'] }`
  - `panchang / v1` -> returns `{ ok: false, reason: 'UNKNOWN_EXPERIENCE' }`
- **No silent fallback:** Silently downgrading `tarot@v3` to `tarot@v2` can cause subtle data corruption or broken config contracts when backend schemas evolve. Instead, unsupported versions render an explicit fallback state while keeping all other experiences operational.
- **Coexistence:** `tarot@v1` and `tarot@v2` coexist simultaneously in the registry and can even render side by side (demonstrated in the Dashboard's **Versioning & Edge Cases** mode).

---

## 8. Lifecycle Management

All experiences share a common finite state machine defined in `src/core/lifecycle/ExperienceLifecycle.ts`:

```text
initializing ──► loading ──► ready ──► completed
     │              │          │           │
     └──────────────┴──────────┴───────────┴──► failed
                                                  │
                    loading ◄─────────────────────┘  (independent retry)
```

- `failed` is reachable from any active state.
- `failed -> loading` enables independent in-place recovery (e.g., Gemstone Retry).
- Invalid transitions (such as `initializing -> completed`, `ready -> initializing`, or `failed -> ready` without loading) are rejected by `transitionStatus(...)`.
- Each `ExperienceRuntime` owns its own status instance, so one experience's state changes never leak into siblings. The Dashboard subscribes via `onStatusChange` purely to display the top-level status summary.

---

## 9. API Failure Handling and Error Boundaries

Reliability is enforced through **two independent isolation layers**:

### Layer 1: Experience-Owned Asynchronous API Failure Handling
- React Error Boundaries do **not** catch rejected promises or event-handler errors.
- Each experience wraps its async calls (`tarot.api.ts`, `gemstone.api.ts`, `consultation.api.ts`) in `try/catch`, tracks mounted/cancellation state to prevent post-unmount state updates, transitions its lifecycle to `failed`, and renders an experience-specific error + retry UI.
- **Built-in demonstration:** `gemstone.api.ts` intentionally rejects attempt #1 with `"Unable to fetch recommendations"`. On initial load:
  - `Tarot (v1)` -> **Ready**
  - `Gemstone (v1)` -> **Failed** (`Failed - Unable to fetch recommendations`)
  - `Consultation (v1)` -> **Ready**
- Tapping **Retry Recommendations** inside Gemstone retries attempt #2 and transitions Gemstone independently to **Ready** without affecting Tarot or Consultation.

### Layer 2: Synchronous Rendering Error Boundary
- `ExperienceErrorBoundary` (`src/core/runtime/ExperienceErrorBoundary.tsx`) wraps each resolved `ExperienceRenderer`.
- If an experience throws during render or lifecycle execution, the boundary catches it, informs `ExperienceRuntime` to mark that experience as `failed`, renders an isolated fallback card, and offers a **Remount Experience** button. Sibling experiences continue running normally.

---

## 10. Adding a New Experience (Example: Panchang)

A separate team can add **Panchang** (`panchang@v1`) with **zero modifications** to `ExperienceRuntime`, `ExperienceRegistry`, `VersionResolver`, `ExperienceDashboard`, or any existing experience:

### Step 1: Create the self-contained experience folder
Create `src/experience/panchang/v1/`:
- `panchang.types.ts` — Define `PanchangConfig` (e.g. `{ timezone: string; location: string }`) and `validatePanchangConfig(raw: Record<string, unknown>)`.
- `panchang.api.ts` — Implement Panchang's async API client (tithi, nakshatra, yoga, karana).
- `PanchangExperience.tsx` — Implement the React Native component accepting `ExperienceProps`, validating `config`, managing local state, catching async errors, cleaning up effects on unmount, and reporting lifecycle status via `onStatusChange`.

### Step 2: Export an explicit registration function
In `src/experience/panchang/v1/index.ts`:

```ts
import {
  experienceRegistry,
  type ExperienceRegistry,
} from '../../../core/registery/ExperienceRegistry';
import { PanchangExperience } from './PanchangExperience';

export function registerPanchangV1(
  registry: ExperienceRegistry = experienceRegistry,
): void {
  registry.register({
    id: 'panchang',
    version: 'v1',
    component: PanchangExperience,
  });
}
```

### Step 3: Wire registration once at startup
Add a single line in `src/registration/registerExperiences.ts`:

```ts
import { registerPanchangV1 } from '../experience/panchang/v1';

export function registerAllExperiences(registry = experienceRegistry): void {
  registerTarotV1(registry);
  registerTarotV2(registry);
  registerGemstoneV1(registry);
  registerConsultationV1(registry);
  registerPanchangV1(registry); // <-- Only wiring change needed
}
```

### Step 4: Enable via backend payload
Once the backend includes `{ "experience": "panchang", "version": "v1", "entryPoint": "chat", "enabled": true, "config": { ... } }`, the platform automatically resolves, renders, tracks lifecycle, and isolates failures for Panchang.

---

## 11. Major Architectural Trade-Offs & Decisions

| Decision | Chosen Approach | Trade-Off / Rationale |
| --- | --- | --- |
| **Registration mechanism** | Explicit `registerAllExperiences()` at boot | Requires a 1-line addition in `registerExperiences.ts`, but eliminates hidden import side effects, guarantees deterministic boot order, and makes registry unit testing trivial. |
| **Version mismatch policy** | Exact `id@version` match; fail gracefully on unknown versions | Prevents silent schema mismatches across incompatible versions. Requires backend-client rollout coordination (feature flags / minimum app version checks). |
| **State management** | Local React state per experience + callback to Runtime | Avoids global store coupling (Redux/Zustand) and ensures experience failures/state never leak across team boundaries. If cross-experience shared context (e.g. user birth chart) is needed later, a read-only Platform Context can be injected via `ExperienceProps`. |
| **Config validation** | Lightweight handwritten type guards per experience | Zero third-party dependencies (no Zod/Yup) while still enforcing strict runtime validation of unknown backend JSON. At larger scale, teams can swap in JSON Schema or Zod internally inside their own experience module without changing core contracts. |
| **Code delivery** | Static TypeScript bundle with server-driven orchestration | Deliberately avoids dynamic JS evaluation (`eval` / remote code execution) to respect mobile security, App Store policies, and predictable release stability. |

---

## 12. Installation and Execution Instructions

### Prerequisites
- Node.js `>= 22.11.0`
- React Native development environment (Xcode / CocoaPods for iOS, Android Studio / JDK for Android)

### Install Dependencies
```bash
npm install
```

For iOS (first time or after native dependency changes):
```bash
cd ios && bundle exec pod install && cd ..
```

### Run the Application
Start Metro:
```bash
npm start
```

In a separate terminal, launch iOS or Android:
```bash
npm run ios
# or
npm run android
```

### Interactive Walkthrough in the App
- **Default Feed (initial screen):** Loads Tarot v1 (`Ready`), Gemstone v1 (`Failed - Unable to fetch recommendations`), and Consultation v1 (`Ready`).
  - Tap **Draw Cards** in Tarot to see mock cards and lifecycle transition to `Completed`.
  - Tap **Retry Recommendations** in Gemstone to recover independently to `Ready`.
  - Tap **Book Consultation** in Consultation to confirm booking and transition to `Completed`.
- **Versioning & Edge Cases toggle (top header):** Switches the mock backend payload to display `tarot@v1` and `tarot@v2` side by side, `tarot@v3` (Unsupported Version fallback), `panchang@v1` (Unknown Experience fallback), and a disabled `consultation@v1` (omitted by runtime).

---

## 13. Testing & Verification Instructions

Run all Jest unit and integration tests:
```bash
npm test -- --watchAll=false
```

Run TypeScript type checking:
```bash
npx tsc --noEmit
```

Run ESLint on application and test sources:
```bash
npx eslint src __tests__ App.tsx
```

### Covered Verification Scenarios
- `__tests__/ExperienceRegistry.test.ts`: Registration of all modules, multi-version storage, duplicate registration rejection, invalid module rejection, safe lookup.
- `__tests__/VersionResolver.test.ts`: Exact resolution (`tarot/v1`, `tarot/v2`), unsupported version handling (`tarot/v3` without fallback), unknown experience handling (`panchang/v1`), lifecycle transition validation & invalid transition rejection.
- `__tests__/ExperienceRuntime.test.tsx`: Disabled experience suppression, config propagation, invalid config containment, Gemstone API failure isolation + independent retry, Tarot card draw, Consultation booking confirmation, synchronous render crash isolation via `ExperienceErrorBoundary`, and live `ExperienceDashboard` lifecycle summary updates.
- `__tests__/App.test.tsx`: Full root application smoke test.
