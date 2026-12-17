import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { ExperienceProps } from '../../../core/types/experience.types';
import { bookConsultation, fetchAvailableAstrologer } from './consultation.api';
import {
  validateConsultationConfig,
  type AstrologerProfile,
  type BookingConfirmation,
} from './consultation.types';

export function ConsultationExperience({
  config,
  onStatusChange,
}: ExperienceProps) {
  const validation = useMemo(
    () => validateConsultationConfig(config),
    [config],
  );

  const [astrologer, setAstrologer] = useState<AstrologerProfile | null>(null);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
    let cancelled = false;

    async function loadAstrologer() {
      if (!validation.valid) {
        onStatusChangeRef.current('failed');
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);
      onStatusChangeRef.current('loading');

      try {
        const profile = await fetchAvailableAstrologer(validation.config);
        if (cancelled || !isMountedRef.current) {
          return;
        }
        setAstrologer(profile);
        setIsLoading(false);
        onStatusChangeRef.current('ready');
      } catch (error) {
        if (cancelled || !isMountedRef.current) {
          return;
        }
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load consultation details.';
        setErrorMessage(message);
        setIsLoading(false);
        onStatusChangeRef.current('failed');
      }
    }

    loadAstrologer();

    return () => {
      cancelled = true;
    };
  }, [validation]);

  const handleBookConsultation = useCallback(async () => {
    if (!validation.valid || !astrologer || isBooking || confirmation) {
      return;
    }

    setIsBooking(true);
    setErrorMessage(null);
    onStatusChangeRef.current('loading');

    try {
      const booking = await bookConsultation(astrologer, validation.config);
      if (!isMountedRef.current) {
        return;
      }
      setConfirmation(booking);
      setIsBooking(false);
      onStatusChangeRef.current('completed');
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to complete booking. Please retry.';
      setErrorMessage(message);
      setIsBooking(false);
      onStatusChangeRef.current('failed');
    }
  }, [validation, astrologer, isBooking, confirmation]);

  if (!validation.valid) {
    return (
      <View style={styles.errorBox} testID="consultation-config-error">
        <Text style={styles.errorTitle}>Invalid Consultation Configuration</Text>
        <Text style={styles.errorText}>{validation.error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container} testID="consultation-v1-experience">
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>
          Type:{' '}
          <Text style={styles.metaValue}>
            {validation.config.mode === 'human_astrologer'
              ? 'Human Astrologer'
              : validation.config.mode}
          </Text>
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color="#B45309" />
          <Text style={styles.loadingText}>Finding available astrologer...</Text>
        </View>
      ) : null}

      {errorMessage ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      {astrologer && !isLoading ? (
        <View style={styles.profileCard}>
          <Text style={styles.astrologerName}>{astrologer.name}</Text>
          <Text style={styles.astrologerDetail}>{astrologer.specialty}</Text>
          <Text style={styles.astrologerMeta}>
            {astrologer.experienceYears} yrs exp •{' '}
            {astrologer.languages.join(', ')}
          </Text>
          <Text style={styles.slotText}>
            Next Slot: {astrologer.nextAvailableSlot}
          </Text>
        </View>
      ) : null}

      {confirmation ? (
        <View
          style={styles.confirmationBox}
          testID="consultation-confirmation"
        >
          <Text style={styles.confirmationTitle}>Consultation Confirmed</Text>
          <Text style={styles.confirmationDetail}>
            Booking ID: {confirmation.bookingId}
          </Text>
          <Text style={styles.confirmationDetail}>
            With: {confirmation.astrologerName} ({confirmation.slot})
          </Text>
        </View>
      ) : astrologer && !isLoading ? (
        <TouchableOpacity
          style={[styles.button, isBooking && styles.buttonDisabled]}
          onPress={handleBookConsultation}
          disabled={isBooking}
          accessibilityRole="button"
          testID="consultation-book-button"
        >
          <Text style={styles.buttonText}>
            {isBooking ? 'Booking...' : 'Book Consultation'}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  metaRow: {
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
  profileCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
    gap: 3,
  },
  astrologerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#92400E',
  },
  astrologerDetail: {
    fontSize: 12,
    color: '#78350F',
  },
  astrologerMeta: {
    fontSize: 12,
    color: '#B45309',
  },
  slotText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
    marginTop: 2,
  },
  button: {
    backgroundColor: '#D97706',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 6,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  confirmationBox: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
    gap: 2,
  },
  confirmationTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#065F46',
  },
  confirmationDetail: {
    fontSize: 12,
    color: '#047857',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#991B1B',
    marginBottom: 2,
  },
  errorText: {
    fontSize: 12,
    color: '#B91C1C',
  },
});
