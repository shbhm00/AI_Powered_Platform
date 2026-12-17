import React from 'react';
import { Text, View } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ExperienceDashboard } from '../src/app/ExperienceDashboard';
import { ExperienceRegistry } from '../src/core/registery/ExperienceRegistry';
import { ExperienceRuntime } from '../src/core/runtime/ExperienceRuntime';
import type {
  ExperienceDefinition,
  ExperienceProps,
  ExperienceStatus,
} from '../src/core/types/experience.types';
import {
  initializeExperienceRegistry,
  registerAllExperiences,
} from '../src/registration/registerExperiences';

function collectText(renderer: ReactTestRenderer.ReactTestRenderer): string {
  const texts = renderer.root.findAllByType(Text);
  return texts
    .map(node =>
      node.props.children instanceof Array
        ? node.props.children.join('')
        : String(node.props.children ?? ''),
    )
    .join(' ');
}

describe('ExperienceRuntime & Experiences integration', () => {
  let registry: ExperienceRegistry;

  beforeEach(() => {
    jest.useFakeTimers();
    registry = new ExperienceRegistry();
    registerAllExperiences(registry);
    initializeExperienceRegistry();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('does not render disabled experiences', async () => {
    const disabledDef: ExperienceDefinition = {
      experience: 'tarot',
      version: 'v1',
      entryPoint: 'chat',
      enabled: false,
      config: { deck: 'classic', maxCards: 3 },
    };

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <ExperienceRuntime definition={disabledDef} registry={registry} />,
      );
    });

    expect(renderer.toJSON()).toBeNull();
  });

  it('handles unsupported versions and unknown experience IDs gracefully', async () => {
    const unsupportedDef: ExperienceDefinition = {
      experience: 'tarot',
      version: 'v3',
      entryPoint: 'chat',
      enabled: true,
      config: { deck: 'classic', maxCards: 3 },
    };

    const unknownDef: ExperienceDefinition = {
      experience: 'panchang',
      version: 'v1',
      entryPoint: 'chat',
      enabled: true,
      config: {},
    };

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <View>
          <ExperienceRuntime definition={unsupportedDef} registry={registry} />
          <ExperienceRuntime definition={unknownDef} registry={registry} />
        </View>,
      );
    });

    const content = collectText(renderer);
    expect(content).toContain('Unsupported Experience Version');
    expect(content).toContain('Unknown Experience');
  });

  it('passes valid config to Tarot v1 and v2 and handles Draw Cards', async () => {
    const v1Def: ExperienceDefinition = {
      experience: 'tarot',
      version: 'v1',
      entryPoint: 'chat',
      enabled: true,
      config: { deck: 'classic', maxCards: 3 },
    };
    const v2Def: ExperienceDefinition = {
      experience: 'tarot',
      version: 'v2',
      entryPoint: 'chat',
      enabled: true,
      config: { deck: 'modern', maxCards: 5 },
    };

    const statuses: Record<string, ExperienceStatus> = {};
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(
        <View>
          <ExperienceRuntime
            definition={v1Def}
            registry={registry}
            onStatusChange={(key, status) => {
              statuses[key] = status;
            }}
          />
          <ExperienceRuntime
            definition={v2Def}
            registry={registry}
            onStatusChange={(key, status) => {
              statuses[key] = status;
            }}
          />
        </View>,
      );
    });

    await act(async () => {
      jest.advanceTimersByTime(200);
    });

    expect(statuses['tarot@v1']).toBe('ready');
    expect(statuses['tarot@v2']).toBe('ready');

    const textBeforeDraw = collectText(renderer);
    expect(textBeforeDraw).toContain('classic');
    expect(textBeforeDraw).toContain('Tarot v2');

    const drawButton = renderer.root.findByProps({
      testID: 'tarot-draw-button',
    });

    await act(async () => {
      drawButton.props.onPress();
    });

    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    expect(statuses['tarot@v1']).toBe('completed');
    const textAfterDraw = collectText(renderer);
    expect(textAfterDraw).toContain('The Fool');
    expect(textAfterDraw).toContain('The Sun');
  });

  it('handles invalid experience configuration safely without crashing', async () => {
    const invalidTarotDef: ExperienceDefinition = {
      experience: 'tarot',
      version: 'v1',
      entryPoint: 'chat',
      enabled: true,
      config: { deck: 'invalid_deck', maxCards: -5 },
    };

    let reportedStatus: ExperienceStatus = 'initializing';
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(
        <ExperienceRuntime
          definition={invalidTarotDef}
          registry={registry}
          onStatusChange={(_, status) => {
            reportedStatus = status;
          }}
        />,
      );
    });

    expect(reportedStatus).toBe('failed');
    expect(collectText(renderer)).toContain('Invalid Tarot Configuration');
  });

  it('isolates Gemstone API failure, allows independent retry, and completes Consultation booking', async () => {
    const tarotDef: ExperienceDefinition = {
      experience: 'tarot',
      version: 'v1',
      entryPoint: 'chat',
      enabled: true,
      config: { deck: 'classic', maxCards: 3 },
    };
    const gemstoneDef: ExperienceDefinition = {
      experience: 'gemstone',
      version: 'v1',
      entryPoint: 'chat',
      enabled: true,
      config: { recommendationMode: 'personalized' },
    };
    const consultationDef: ExperienceDefinition = {
      experience: 'consultation',
      version: 'v1',
      entryPoint: 'chat',
      enabled: true,
      config: { mode: 'human_astrologer' },
    };

    const statuses: Record<string, ExperienceStatus> = {};
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(
        <View>
          <ExperienceRuntime
            definition={tarotDef}
            registry={registry}
            onStatusChange={(k, s) => {
              statuses[k] = s;
            }}
          />
          <ExperienceRuntime
            definition={gemstoneDef}
            registry={registry}
            onStatusChange={(k, s) => {
              statuses[k] = s;
            }}
          />
          <ExperienceRuntime
            definition={consultationDef}
            registry={registry}
            onStatusChange={(k, s) => {
              statuses[k] = s;
            }}
          />
        </View>,
      );
    });

    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    // Initial state: Tarot Ready, Gemstone Failed, Consultation Ready
    expect(statuses['tarot@v1']).toBe('ready');
    expect(statuses['gemstone@v1']).toBe('failed');
    expect(statuses['consultation@v1']).toBe('ready');
    expect(collectText(renderer)).toContain(
      'Failed - Unable to fetch recommendations',
    );

    // Retry Gemstone independently
    const retryButton = renderer.root.findByProps({
      testID: 'gemstone-retry-button',
    });
    await act(async () => {
      retryButton.props.onPress();
    });
    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    expect(statuses['gemstone@v1']).toBe('ready');
    expect(statuses['tarot@v1']).toBe('ready');
    expect(statuses['consultation@v1']).toBe('ready');
    expect(collectText(renderer)).toContain('Yellow Sapphire (Pukhraj)');

    // Book Consultation
    const bookButton = renderer.root.findByProps({
      testID: 'consultation-book-button',
    });
    await act(async () => {
      bookButton.props.onPress();
    });
    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    expect(statuses['consultation@v1']).toBe('completed');
    expect(collectText(renderer)).toContain('Consultation Confirmed');
  });

  it('isolates synchronous rendering exceptions via ExperienceErrorBoundary', async () => {
    const consoleErrorSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    const CrashingExperience: React.FC<ExperienceProps> = () => {
      throw new Error('Simulated render crash');
    };

    registry.register({
      id: 'buggy',
      version: 'v1',
      component: CrashingExperience,
    });

    const buggyDef: ExperienceDefinition = {
      experience: 'buggy',
      version: 'v1',
      entryPoint: 'chat',
      enabled: true,
      config: {},
    };
    const tarotDef: ExperienceDefinition = {
      experience: 'tarot',
      version: 'v1',
      entryPoint: 'chat',
      enabled: true,
      config: { deck: 'classic', maxCards: 3 },
    };

    const statuses: Record<string, ExperienceStatus> = {};
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(
        <View>
          <ExperienceRuntime
            definition={buggyDef}
            registry={registry}
            onStatusChange={(k, s) => {
              statuses[k] = s;
            }}
          />
          <ExperienceRuntime
            definition={tarotDef}
            registry={registry}
            onStatusChange={(k, s) => {
              statuses[k] = s;
            }}
          />
        </View>,
      );
    });

    await act(async () => {
      jest.advanceTimersByTime(200);
    });

    expect(statuses['buggy@v1']).toBe('failed');
    expect(statuses['tarot@v1']).toBe('ready');

    const content = collectText(renderer);
    expect(content).toContain('Simulated render crash');
    expect(content).toContain('Draw Cards');

    consoleErrorSpy.mockRestore();
  });

  it('reflects lifecycle statuses in ExperienceDashboard', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}
        >
          <ExperienceDashboard />
        </SafeAreaProvider>,
      );
    });

    // Advance past mockBackend fetch (250ms) and experience init APIs (250ms)
    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    await act(async () => {
      jest.advanceTimersByTime(400);
    });

    const summary = renderer.root.findByProps({
      testID: 'dashboard-status-summary',
    });
    const summaryText = summary
      .findAllByType(Text)
      .map(n =>
        n.props.children instanceof Array
          ? n.props.children.join('')
          : String(n.props.children ?? ''),
      )
      .join(' ');

    expect(summaryText).toContain('tarot (v1)');
    expect(summaryText).toContain('gemstone (v1)');
    expect(summaryText).toContain('consultation (v1)');
    expect(summaryText).toContain('Ready');
    expect(summaryText).toContain('Failed');

    await act(async () => {
      renderer.unmount();
    });
  });
});
