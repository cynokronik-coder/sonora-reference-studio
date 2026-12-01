import { describe, expect, it } from 'vitest';
import { DISBAND_STEMS, disbandStemLabel, estimateSixStemCredits } from './stems';

describe('Disband stem integration helpers', () => {
  it('uses the six supported model outputs', () => {
    expect(DISBAND_STEMS).toHaveLength(6);
    expect(DISBAND_STEMS).toContain('vocals');
    expect(DISBAND_STEMS).toContain('instrumental.drums');
    expect(DISBAND_STEMS).toContain('instrumental.other');
  });

  it('estimates the documented 10 credits per minute with upward rounding and a 10-credit minimum', () => {
    expect(estimateSixStemCredits(1)).toBe(10);
    expect(estimateSixStemCredits(60)).toBe(10);
    expect(estimateSixStemCredits(61)).toBe(11);
    expect(estimateSixStemCredits(210)).toBe(35);
    expect(estimateSixStemCredits(360)).toBe(60);
  });

  it('rejects invalid durations rather than displaying a misleading estimate', () => {
    expect(() => estimateSixStemCredits(0)).toThrow(RangeError);
    expect(() => estimateSixStemCredits(-1)).toThrow(RangeError);
    expect(() => estimateSixStemCredits(Number.NaN)).toThrow(RangeError);
    expect(() => estimateSixStemCredits(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it('uses human-readable stem names', () => {
    expect(disbandStemLabel('instrumental.drums')).toBe('Drums');
    expect(disbandStemLabel('instrumental.other')).toBe('Other instruments');
  });
});
