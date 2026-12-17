import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { ExperienceProps } from '../../../core/types/experience.types';
import { fetchGemstoneRecommendations } from './gemstone.api';
import {
  validateGemstoneConfig,
  type GemstoneRecommendation,
} from './gemstone.types';

export function GemstoneExperience({
  config,
  onStatusChange,
}: ExperienceProps) {
  const validation = useMemo(() => validateGemstoneConfig(config), [config]);

  const [recommendations, setRecommendations] = useState<
    GemstoneRecommendation[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(1);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const onStatusChangeRef = useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadRecommendations = useCallback(
    async (currentAttempt: number) => {
      if (!validation.valid) {
        onStatusChangeRef.current('failed');
        return;
      }

      const activeRequestId = ++requestIdRef.current;
      setIsLoading(true);
      setErrorMessage(null);
      onStatusChangeRef.current('loading');

      try {
        const result = await fetchGemstoneRecommendations(validation.config, {
          attempt: currentAttempt,
        });

        if (!isMountedRef.current || requestIdRef.current !== activeRequestId) {
          return;
        }

        setRecommendations(result);
        setIsLoading(false);
        onStatusChangeRef.current('ready');
      } catch (error) {
        if (!isMountedRef.current || requestIdRef.current !== activeRequestId) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : 'Unable to fetch recommendations';
        setErrorMessage(message);
        setRecommendations([]);
        setIsLoading(false);
        onStatusChangeRef.current('failed');
      }
    },
    [validation],
  );

  useEffect(() => {
    loadRecommendations(attempt);
  }, [attempt, loadRecommendations]);

  const handleRetry = useCallback(() => {
    if (isLoading) {
      return;
    }
    setAttempt(prev => prev + 1);
  }, [isLoading]);

  if (!validation.valid) {
    return (
      <View style={styles.errorBox} testID="gemstone-config-error">
        <Text style={styles.errorTitle}>Invalid Gemstone Configuration</Text>
        <Text style={styles.errorText}>{validation.error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container} testID="gemstone-v1-experience">
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>
          Mode:{' '}
          <Text style={styles.metaValue}>
            {validation.config.recommendationMode}
          </Text>
        </Text>
        <Text style={styles.metaText}>
          Attempt: <Text style={styles.metaValue}>{attempt}</Text>
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.loadingRow} testID="gemstone-loading">
          <ActivityIndicator size="small" color="#0D9488" />
          <Text style={styles.loadingText}>
            Fetching {validation.config.recommendationMode} recommendations...
          </Text>
        </View>
      ) : null}

      {errorMessage && !isLoading ? (
        <View style={styles.errorBox} testID="gemstone-error">
          <Text style={styles.errorTitle}>Failed - {errorMessage}</Text>
          <Text style={styles.errorHint}>
            API failure isolated to Gemstone. Retry to recover independently.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleRetry}
            accessibilityRole="button"
            testID="gemstone-retry-button"
          >
            <Text style={styles.retryButtonText}>Retry Recommendations</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {recommendations.length > 0 && !isLoading ? (
        <View style={styles.list} testID="gemstone-recommendations-list">
          {recommendations.map(item => (
            <View key={item.id} style={styles.gemCard}>
              <Text style={styles.gemName}>{item.name}</Text>
              <Text style={styles.gemMeta}>
                Planet: {item.planet} • Best Day: {item.wearingDay}
              </Text>
              <Text style={styles.gemBenefit}>{item.benefit}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
  },
  metaText: {
    fontSize: 13,
    color: '#475569',
  },
  metaValue: {
    fontWeight: '700',
    color: '#0F172A',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#475569',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
    gap: 6,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#991B1B',
  },
  errorText: {
    fontSize: 12,
    color: '#B91C1C',
  },
  errorHint: {
    fontSize: 12,
    color: '#7F1D1D',
  },
  retryButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginTop: 2,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  list: {
    gap: 8,
  },
  gemCard: {
    backgroundColor: '#F0FDFA',
    borderColor: '#99F6E4',
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
    gap: 2,
  },
  gemName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#115E59',
  },
  gemMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F766E',
  },
  gemBenefit: {
    fontSize: 12,
    color: '#134E4A',
  },
});
