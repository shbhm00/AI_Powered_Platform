import type React from 'react';
import {
  DuplicateExperienceRegistrationError,
  ExperienceRegistry,
  InvalidExperienceModuleError,
  createExperienceKey,
} from '../src/core/registery/ExperienceRegistry';
import type { ExperienceProps } from '../src/core/types/experience.types';
import { registerAllExperiences } from '../src/registration/registerExperiences';

const DummyExperience: React.FC<ExperienceProps> = () => null;

describe('ExperienceRegistry', () => {
  it('registers all platform experiences successfully', () => {
    const registry = new ExperienceRegistry();
    registerAllExperiences(registry);

    expect(registry.has('tarot', 'v1')).toBe(true);
    expect(registry.has('tarot', 'v2')).toBe(true);
    expect(registry.has('gemstone', 'v1')).toBe(true);
    expect(registry.has('consultation', 'v1')).toBe(true);
    expect(registry.getAll()).toHaveLength(4);
  });

  it('uses unique experience@version keys and supports multiple versions', () => {
    expect(createExperienceKey('tarot', 'v1')).toBe('tarot@v1');
    expect(createExperienceKey('tarot', 'v2')).toBe('tarot@v2');

    const registry = new ExperienceRegistry();
    registry.register({
      id: 'tarot',
      version: 'v1',
      component: DummyExperience,
    });
    registry.register({
      id: 'tarot',
      version: 'v2',
      component: DummyExperience,
    });

    expect(registry.getVersions('tarot')).toEqual(['v1', 'v2']);
  });

  it('rejects duplicate registration for the same id and version', () => {
    const registry = new ExperienceRegistry();
    registry.register({
      id: 'tarot',
      version: 'v1',
      component: DummyExperience,
    });

    expect(() =>
      registry.register({
        id: 'tarot',
        version: 'v1',
        component: DummyExperience,
      }),
    ).toThrow(DuplicateExperienceRegistrationError);
  });

  it('rejects invalid experience modules', () => {
    const registry = new ExperienceRegistry();

    expect(() =>
      registry.register({
        id: '',
        version: 'v1',
        component: DummyExperience,
      }),
    ).toThrow(InvalidExperienceModuleError);
  });

  it('returns undefined safely when looking up unregistered experiences', () => {
    const registry = new ExperienceRegistry();
    expect(registry.resolve('unknown', 'v1')).toBeUndefined();
    expect(registry.hasExperience('unknown')).toBe(false);
    expect(registry.getVersions('unknown')).toEqual([]);
  });
});
