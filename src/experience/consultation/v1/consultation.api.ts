import type {
  AstrologerProfile,
  BookingConfirmation,
  ConsultationConfig,
} from './consultation.types';

const MOCK_ASTROLOGER: AstrologerProfile = {
  id: 'astro-101',
  name: 'Acharya Raghav Sharma',
  specialty: 'Vedic Astrology & Career Muhurta',
  experienceYears: 14,
  languages: ['English', 'Hindi'],
  nextAvailableSlot: 'Today, 7:30 PM IST',
};

export interface ConsultationApiOptions {
  delayMs?: number;
  simulateFailure?: boolean;
}

export async function fetchAvailableAstrologer(
  _config: ConsultationConfig,
  options: ConsultationApiOptions = {},
): Promise<AstrologerProfile> {
  const { delayMs = 150, simulateFailure = false } = options;

  await new Promise<void>(resolve => setTimeout(resolve, delayMs));

  if (simulateFailure) {
    throw new Error('Unable to load astrologer availability.');
  }

  return {
    ...MOCK_ASTROLOGER,
    languages: [...MOCK_ASTROLOGER.languages],
  };
}

export async function bookConsultation(
  astrologer: AstrologerProfile,
  config: ConsultationConfig,
  options: ConsultationApiOptions = {},
): Promise<BookingConfirmation> {
  const { delayMs = 300, simulateFailure = false } = options;

  await new Promise<void>(resolve => setTimeout(resolve, delayMs));

  if (simulateFailure) {
    throw new Error('Booking service failed. Please try again.');
  }

  return {
    bookingId: `MNK-${astrologer.id.toUpperCase()}-2026`,
    astrologerName: astrologer.name,
    slot: astrologer.nextAvailableSlot,
    mode: config.mode,
  };
}
