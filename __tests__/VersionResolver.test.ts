import {
  canTransitionStatus,
  transitionStatus,
} from '../src/core/lifecycle/ExperienceLifecycle';
import { ExperienceRegistry } from '../src/core/registery/ExperienceRegistry';
import { resolveExperience } from '../src/core/resolver/VersionResolver';
import { TarotExperience } from '../src/experience/tarot/v1';
import { TarotExperienceV2 } from '../src/experience/tarot/v2';
import { registerAllExperiences } from '../src/registration/registerExperiences';

describe('VersionResolver', () => {
  let registry: ExperienceRegistry;

  beforeEach(() => {
    registry = new ExperienceRegistry();
    registerAllExperiences(registry);
  });

  it('resolves tarot/v1 to TarotExperience', () => {
    const result = resolveExperience(
      { experience: 'tarot', version: 'v1' },
      registry,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.key).toBe('tarot@v1');
      expect(result.module.component).toBe(TarotExperience);
    }
  });

  it('resolves tarot/v2 to TarotExperienceV2 without colliding with v1', () => {
    const result = resolveExperience(
      { experience: 'tarot', version: 'v2' },
      registry,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.key).toBe('tarot@v2');
      expect(result.module.component).toBe(TarotExperienceV2);
    }
  });

  it('handles unsupported versions gracefully without falling back', () => {
    const result = resolveExperience(
      { experience: 'tarot', version: 'v3' },
      registry,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('UNSUPPORTED_VERSION');
      if (result.reason === 'UNSUPPORTED_VERSION') {
        expect(result.availableVersions).toEqual(['v1', 'v2']);
      }
    }
  });

  it('handles unknown experience IDs gracefully', () => {
    const result = resolveExperience(
      { experience: 'panchang', version: 'v1' },
      registry,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('UNKNOWN_EXPERIENCE');
    }
  });
});

describe('ExperienceLifecycle', () => {
  it('allows standard lifecycle transitions and failure from any active state', () => {
    expect(canTransitionStatus('initializing', 'loading')).toBe(true);
    expect(canTransitionStatus('loading', 'ready')).toBe(true);
    expect(canTransitionStatus('ready', 'completed')).toBe(true);
    expect(canTransitionStatus('initializing', 'failed')).toBe(true);
    expect(canTransitionStatus('loading', 'failed')).toBe(true);
    expect(canTransitionStatus('ready', 'failed')).toBe(true);
    expect(canTransitionStatus('completed', 'failed')).toBe(true);
    expect(canTransitionStatus('failed', 'loading')).toBe(true);
  });

  it('prevents invalid lifecycle transitions', () => {
    const jumpToCompleted = transitionStatus('initializing', 'completed');
    expect(jumpToCompleted.transitioned).toBe(false);
    expect(jumpToCompleted.status).toBe('initializing');

    const backToInit = transitionStatus('ready', 'initializing');
    expect(backToInit.transitioned).toBe(false);
    expect(backToInit.status).toBe('ready');

    const failedDirectlyToReady = transitionStatus('failed', 'ready');
    expect(failedDirectlyToReady.transitioned).toBe(false);
    expect(failedDirectlyToReady.status).toBe('failed');
  });
});
