import { describe, expect, it } from 'vitest';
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
