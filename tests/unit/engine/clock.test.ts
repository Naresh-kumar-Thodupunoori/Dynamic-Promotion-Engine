import { FixedClock, SystemClock } from '../../../src/engine/clock';

describe('IClock implementations', () => {
  it('FixedClock returns the configured instant', () => {
    const fixed = new Date('2026-05-15T21:00:00.000Z');
    const clock = new FixedClock(fixed);
    expect(clock.now().toISOString()).toBe(fixed.toISOString());
  });

  it('SystemClock returns a Date close to now', () => {
    const before = Date.now();
    const clock = new SystemClock();
    const after = Date.now();
    expect(clock.now().getTime()).toBeGreaterThanOrEqual(before);
    expect(clock.now().getTime()).toBeLessThanOrEqual(after);
  });
});
