import type { ComponentType } from 'react';

// Common lifecycle shared by all experiences
export type ExperienceStatus =
  | 'initializing'
  | 'loading'
  | 'ready'
  | 'completed'
  | 'failed';

// Configuration received from backend
export interface ExperienceDefinition {
  experience: string;
  version: string;
  entryPoint: string;
  enabled: boolean;
  config: Record<string, unknown>;
}

// Props received by every experience
export interface ExperienceProps {
  config: Record<string, unknown>;
  onStatusChange: (status: ExperienceStatus) => void;
}

// Contract for registering an experience
export interface ExperienceModule {
  id: string;
  version: string;
  component: ComponentType<ExperienceProps>;
}

// Unique registry key format (e.g. "tarot@v1")
export type ExperienceKey = `${string}@${string}`;

// Backend response payload containing experience definitions
export interface ExperienceBackendResponse {
  experiences: ExperienceDefinition[];
}

// Discriminated union representing exact version resolution outcome
export type ExperienceResolutionResult =
  | {
      ok: true;
      key: ExperienceKey;
      module: ExperienceModule;
    }
  | {
      ok: false;
      reason: 'UNKNOWN_EXPERIENCE';
      experienceId: string;
      requestedVersion: string;
      message: string;
    }
  | {
      ok: false;
      reason: 'UNSUPPORTED_VERSION';
      experienceId: string;
      requestedVersion: string;
      availableVersions: string[];
      message: string;
    };

