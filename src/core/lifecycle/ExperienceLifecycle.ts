import type { ExperienceStatus } from '../types/experience.types';

/**
 * Common lifecycle state machine shared across all experiences:
 *
 *   initializing -> loading -> ready -> completed
 *         \            \         \         /
 *          +------------+---------+-------+---> failed
 *                                               |
 *                         loading <-------------+  (retry / recovery)
 *
 * Notes:
 * - "failed" is reachable from any active state.
 * - "initializing" cannot be re-entered after leaving it (requires a full remount).
 * - "completed" cannot be entered directly from "initializing" or "failed".
 * - "loading" is reachable from "ready", "completed", or "failed" to support user actions and retries.
 */
export const ALLOWED_LIFECYCLE_TRANSITIONS: Readonly<
  Record<ExperienceStatus, readonly ExperienceStatus[]>
> = {
  initializing: ['loading', 'ready', 'failed'],
  loading: ['ready', 'completed', 'failed'],
  ready: ['loading', 'completed', 'failed'],
  completed: ['loading', 'failed'],
  failed: ['loading'],
};

export interface LifecycleTransitionResult {
  status: ExperienceStatus;
  transitioned: boolean;
  reason?: string;
}

export function canTransitionStatus(
  from: ExperienceStatus,
  to: ExperienceStatus,
): boolean {
  if (from === to) {
    return true;
  }

  return ALLOWED_LIFECYCLE_TRANSITIONS[from].includes(to);
}

export function transitionStatus(
  current: ExperienceStatus,
  next: ExperienceStatus,
): LifecycleTransitionResult {
  if (current === next) {
    return { status: current, transitioned: false };
  }

  if (!canTransitionStatus(current, next)) {
    return {
      status: current,
      transitioned: false,
      reason: `Invalid lifecycle transition from "${current}" to "${next}".`,
    };
  }

  return {
    status: next,
    transitioned: true,
  };
}

export interface StatusDisplayMeta {
  label: string;
  backgroundColor: string;
  textColor: string;
}

export const STATUS_DISPLAY_META: Readonly<
  Record<ExperienceStatus, StatusDisplayMeta>
> = {
  initializing: {
    label: 'Initializing',
    backgroundColor: '#E5E7EB',
    textColor: '#374151',
  },
  loading: {
    label: 'Loading',
    backgroundColor: '#DBEAFE',
    textColor: '#1D4ED8',
  },
  ready: {
    label: 'Ready',
    backgroundColor: '#DCFCE7',
    textColor: '#15803D',
  },
  completed: {
    label: 'Completed',
    backgroundColor: '#E0E7FF',
    textColor: '#4338CA',
  },
  failed: {
    label: 'Failed',
    backgroundColor: '#FEE2E2',
    textColor: '#B91C1C',
  },
};

export function getStatusDisplayMeta(
  status: ExperienceStatus,
): StatusDisplayMeta {
  return STATUS_DISPLAY_META[status];
}
