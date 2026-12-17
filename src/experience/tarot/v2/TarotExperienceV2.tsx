import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ExperienceProps } from '../../../core/types/experience.types';
import { validateTarotConfig } from '../v1/tarot.types';

/**
 * Minimal Tarot v2 implementation demonstrating clean version coexistence
 * alongside Tarot v1 without altering the core runtime.
 */
export function TarotExperienceV2({ config, onStatusChange }: ExperienceProps) {
  const validation = useMemo(() => validateTarotConfig(config), [config]);

  const isMountedRef = useRef(true);
  const onStatusChangeRef = useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!validation.valid) {
      onStatusChangeRef.current('failed');
      return;
    }

    onStatusChangeRef.current('loading');
    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        onStatusChangeRef.current('ready');
      }
    }, 60);

    return () => {
      clearTimeout(timer);
    };
  }, [validation]);

  if (!validation.valid) {
    return (
      <View style={styles.errorBox}>
        <Text style={styles.errorText}>{validation.error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container} testID="tarot-v2-experience">
      <View style={styles.versionBanner}>
        <Text style={styles.versionBannerText}>
          Tarot v2 — Enhanced Spread Preview
        </Text>
      </View>
      <Text style={styles.summary}>
        Coexisting v2 experience configured with "{validation.config.deck}" deck
        and up to {validation.config.maxCards} cards.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  versionBanner: {
    backgroundColor: '#EDE9FE',
    borderColor: '#C4B5FD',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  versionBannerText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5B21B6',
  },
  summary: {
    fontSize: 13,
    color: '#475569',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
  },
  errorText: {
    fontSize: 12,
    color: '#B91C1C',
  },
});
