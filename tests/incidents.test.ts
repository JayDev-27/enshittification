import { afterEach, describe, expect, it, vi } from 'vitest';
import { localToday, today as utcToday } from '#lib/dates.ts';
import { board, daysBetween, longestRun } from '#lib/incidents.ts';
import type { Category, Entry, Severity, Status } from '#lib/data/types.ts';

const today = '2026-11-21';

const change = (
  key: string,
  date: string,
  severity: Severity = 1,
  category: Category = 'ads',
  status: Status = 'in-force'
) => ({ key, path: `/tubely/${key}`, date, severity, category, status, title: key }) as Entry;

describe('daysBetween', () => {
  it('counts whole days, a partial date from its first day', () => {
    expect(daysBetween('2026-11-20', today)).toBe(1);
    expect(daysBetween('2026-11', today)).toBe(20);
    expect(daysBetween('2026', '2026-01-01')).toBe(0);
  });

  it("doesn't go below zero for a date ahead", () => {
    expect(daysBetween('2026-12-01', today)).toBe(0);
  });
});

describe('board', () => {
  it('runs each counter from the newest change that resets it', () => {
    const { last, counters } = board(
      [
        change('ad', '2026-11-01', 1),
        change('rise', '2026-10-01', 1, 'price-rise'),
        change('backed-down', '2026-09-01', 5, 'bricked', 'reversed'),
        change('bricked', '2026-08-01', 5, 'bricked')
      ],
      today
    );
    expect(last?.title).toBe('ad');
    expect(counters.map(({ id, change }) => [id, change.title])).toEqual([
      ['price-rise', 'rise'],
      ['ads', 'ad'],
      ['loss', 'bricked']
    ]);
  });

  it('leaves out a counter nothing has reset yet', () => {
    const { counters } = board([change('ad', '2026-11-01')], today);
    expect(counters.map(({ id }) => id)).toEqual(['ads']);
  });
});

describe('longestRun', () => {
  it('finds the longest gap in five years and the change that ended it', () => {
    const run = longestRun(
      [
        change('latest', '2026-03-01'),
        change('ended', '2026-01-31'),
        change('started', '2025-12-01'),
        change('ancient', '2019-01-01')
      ],
      today
    );
    expect(run).toMatchObject({ days: 61, ended: { title: 'ended' } });
  });

  it('has no record with fewer than two changes', () => {
    expect(longestRun([change('alone', '2026-01-01')], today)).toEqual({ days: 0 });
  });
});

describe('localToday', () => {
  const prevTz = process.env.TZ;

  afterEach(() => {
    vi.useRealTimers();
    if (prevTz === undefined) delete process.env.TZ;
    else process.env.TZ = prevTz;
  });

  it('uses the local calendar day rather than UTC when west or east of UTC', () => {
    vi.useFakeTimers();
    // 2026-12-17T06:30:00Z is still 2026-12-16 22:30 in America/Los_Angeles
    process.env.TZ = 'America/Los_Angeles';
    vi.setSystemTime(new Date('2026-12-17T06:30:00Z'));
    expect(utcToday()).toBe('2026-12-17');
    expect(localToday()).toBe('2026-12-16');

    // 2026-12-17T23:30:00Z is already 2026-12-18 08:30 in Asia/Tokyo
    process.env.TZ = 'Asia/Tokyo';
    vi.setSystemTime(new Date('2026-12-17T23:30:00Z'));
    expect(utcToday()).toBe('2026-12-17');
    expect(localToday()).toBe('2026-12-18');
  });
});
