export type Mode = 'beginner' | 'advanced';

export const DEFAULT_MODE: Mode = 'beginner';

/**
 * New installations start in the guided Beginner experience.
 * Existing explicit Engineer preferences remain unchanged.
 * Invalid or unknown stored values fail safely to Beginner.
 */
export function readModePreference(value: string | null | undefined): Mode {
  return value === 'advanced' ? 'advanced' : DEFAULT_MODE;
}
