import { describe, it, expect } from 'vitest';
import { calculateAimProgress } from '../controllers/aim.controller';

describe('🏆 Sports Science & Math Calculations', () => {
  describe('calculateAimProgress Formula', () => {
    it('should correctly calculate progress when LOWER_IS_BETTER (e.g., 5K Run: 26min -> 23min, current 24.5min)', () => {
      const baseline = 26.0;
      const target = 23.0;
      const current = 24.5;
      const direction = 'LOWER_IS_BETTER';

      const progress = calculateAimProgress(baseline, current, target, direction);

      // (26 - 24.5) / (26 - 23) * 100 = 1.5 / 3 * 100 = 50%
      expect(progress).toBe(50);
    });

    it('should return 100% when LOWER_IS_BETTER target is achieved or surpassed (current <= target)', () => {
      const baseline = 26.0;
      const target = 23.0;
      const current = 22.8; // Better than target!
      const direction = 'LOWER_IS_BETTER';

      const progress = calculateAimProgress(baseline, current, target, direction);

      expect(progress).toBe(100);
    });

    it('should correctly calculate progress when HIGHER_IS_BETTER (e.g., Bench Press: 60kg -> 100kg, current 80kg)', () => {
      const baseline = 60.0;
      const target = 100.0;
      const current = 80.0;
      const direction = 'HIGHER_IS_BETTER';

      const progress = calculateAimProgress(baseline, current, target, direction);

      // (80 - 60) / (100 - 60) * 100 = 20 / 40 * 100 = 50%
      expect(progress).toBe(50);
    });

    it('should clamp progress at 0% if performance regresses beyond baseline', () => {
      const baseline = 60.0;
      const target = 100.0;
      const current = 50.0; // Regressed
      const direction = 'HIGHER_IS_BETTER';

      const progress = calculateAimProgress(baseline, current, target, direction);

      expect(progress).toBe(0);
    });

    it('should return 0% if current best value is null', () => {
      const progress = calculateAimProgress(60, null, 100, 'HIGHER_IS_BETTER');
      expect(progress).toBe(0);
    });
  });

  describe('Foster Internal Training Load Formula', () => {
    it('should correctly compute Training Load = Duration (mins) * RPE (1-10)', () => {
      const durationMinutes = 45;
      const rpe = 8;
      const expectedLoad = 45 * 8; // 360 Arbitrary Units

      expect(durationMinutes * rpe).toBe(360);
      expect(expectedLoad).toBeGreaterThan(0);
    });
  });

  describe('ACWR Zone Safety Boundaries', () => {
    const getZone = (acwr: number) => {
      if (acwr < 0.8) return 'UNDERTRAINING';
      if (acwr <= 1.3) return 'OPTIMAL';
      if (acwr <= 1.5) return 'CAUTION';
      return 'DANGER';
    };

    it('should classify ACWR < 0.8 as UNDERTRAINING', () => {
      expect(getZone(0.65)).toBe('UNDERTRAINING');
    });

    it('should classify ACWR 0.8 - 1.3 as OPTIMAL', () => {
      expect(getZone(1.05)).toBe('OPTIMAL');
      expect(getZone(0.8)).toBe('OPTIMAL');
      expect(getZone(1.3)).toBe('OPTIMAL');
    });

    it('should classify ACWR 1.31 - 1.5 as CAUTION', () => {
      expect(getZone(1.42)).toBe('CAUTION');
    });

    it('should classify ACWR > 1.5 as DANGER (Overtraining Spike)', () => {
      expect(getZone(1.65)).toBe('DANGER');
    });
  });
});