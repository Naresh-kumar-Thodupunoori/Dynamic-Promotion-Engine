import {
  formatLocalTime,
  getHourInLocal,
  getLocalTimeZone,
  toIsoStringInLocal,
} from '../../../src/engine/local-time';

describe('local-time', () => {
  it('getHourInLocal uses the system timezone', () => {
    const atEightPm = new Date(2026, 4, 15, 20, 0, 0);
    expect(getHourInLocal(atEightPm)).toBe(20);
    expect(getHourInLocal(new Date(2026, 4, 15, 19, 59, 0))).toBe(19);
  });

  it('formatLocalTime returns HH:mm', () => {
    expect(formatLocalTime(new Date(2026, 4, 15, 20, 56, 31))).toBe('20:56');
  });

  it('toIsoStringInLocal formats with the system offset and round-trips', () => {
    const date = new Date(2026, 4, 15, 21, 30, 45, 123);
    const iso = toIsoStringInLocal(date);
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}[+-]\d{2}:\d{2}$/);
    expect(new Date(iso).getTime()).toBe(date.getTime());
  });

  it('getLocalTimeZone returns a non-empty IANA name', () => {
    expect(getLocalTimeZone().length).toBeGreaterThan(0);
  });
});
