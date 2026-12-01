import { describe, expect, it } from 'vitest';
import { DEFAULT_MODE, readModePreference } from './mode';

describe('Sonora interface mode preference', () => {
  it('starts new installations in Beginner mode', () => {
    expect(DEFAULT_MODE).toBe('beginner');
    expect(readModePreference(null)).toBe('beginner');
    expect(readModePreference(undefined)).toBe('beginner');
  });

  it('preserves an existing explicit Engineer preference', () => {
    expect(readModePreference('advanced')).toBe('advanced');
  });

  it('preserves an existing explicit Beginner preference', () => {
    expect(readModePreference('beginner')).toBe('beginner');
  });

  it('falls back safely when browser storage contains an unknown value', () => {
    expect(readModePreference('expert')).toBe('beginner');
    expect(readModePreference('')).toBe('beginner');
    expect(readModePreference('null')).toBe('beginner');
  });
});
