export type ConsultationMode = 'human_astrologer';

export interface ConsultationConfig {
  mode: ConsultationMode;
}

export interface AstrologerProfile {
  id: string;
  name: string;
  specialty: string;
  experienceYears: number;
  languages: string[];
  nextAvailableSlot: string;
}

export interface BookingConfirmation {
  bookingId: string;
  astrologerName: string;
  slot: string;
  mode: ConsultationMode;
}

export type ConsultationConfigValidationResult =
  | { valid: true; config: ConsultationConfig }
  | { valid: false; error: string };

const VALID_MODES: readonly ConsultationMode[] = ['human_astrologer'];

/**
 * Consultation owns validation and interpretation of its configuration contract.
 */
export function validateConsultationConfig(
  rawConfig: Record<string, unknown>,
): ConsultationConfigValidationResult {
  if (!rawConfig || typeof rawConfig !== 'object') {
    return {
      valid: false,
      error: 'Consultation configuration is missing or malformed.',
    };
  }

  const { mode } = rawConfig;

  if (
    typeof mode !== 'string' ||
    !VALID_MODES.includes(mode as ConsultationMode)
  ) {
    return {
      valid: false,
      error: `Invalid consultation mode "${String(mode)}". Expected: ${VALID_MODES.join(', ')}.`,
    };
  }

  return {
    valid: true,
    config: {
      mode: mode as ConsultationMode,
    },
  };
}
