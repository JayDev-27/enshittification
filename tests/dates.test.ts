import { afterEach, describe, expect, it, vi } from 'vitest';
import { localToday } from '#lib/dates.ts';

describe('localToday', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it.each([
    ['America/Los_Angeles', '2026-12-17T06:30:00Z', '2026-12-16'],
    ['Asia/Tokyo', '2026-12-17T23:30:00Z', '2026-12-18']
  ])('is the day it is in %s, rather than in UTC', (zone, now, day) => {
    vi.stubEnv('TZ', zone);
    vi.useFakeTimers({ now: new Date(now) });
    expect(localToday()).toBe(day);
  });
});
