import { describe, expect, it } from 'vitest';
import { specialHours } from './seo';

describe('holiday hours for search engines', () => {
  it('lists only days that differ from a normal week, and marks closed days', () => {
    const days = specialHours(new Date(2026, 11, 20));
    expect(days.map((d) => d.validFrom)).not.toContain('2026-12-21');
    expect(days.find((d) => d.validFrom === '2026-12-24')).toMatchObject({ opens: '09:00', closes: '15:00' });
    expect(days.find((d) => d.validFrom === '2026-12-25')).toMatchObject({ opens: '00:00', closes: '00:00' });
  });

  it('leaves out days that have passed', () => {
    expect(specialHours(new Date(2027, 0, 1)).map((d) => d.validFrom)).toEqual(['2027-01-01', '2027-01-02']);
    expect(specialHours(new Date(2027, 1, 1))).toEqual([]);
  });
});
