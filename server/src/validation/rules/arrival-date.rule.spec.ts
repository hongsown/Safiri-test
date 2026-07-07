import { describe, it, expect, vi, afterEach } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { arrivalDateRule } from './arrival-date.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('arrivalDateRule', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns no issues for an arrival date within the 14-day review window', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-07-06T00:00:00Z'));
    expect(arrivalDateRule(buildShipment({ arrivalDate: '2026-06-25' }), null)).toEqual([]);
  });

  it('flags an arrival date more than 14 days in the past as HIGH', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-07-06T00:00:00Z'));
    const issues = arrivalDateRule(buildShipment({ arrivalDate: '2026-06-01' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'ARRIVAL_DATE_OUTSIDE_REVIEW_WINDOW', severity: IssueSeverity.HIGH }),
    ]);
  });

  it('returns no issues when arrival date is missing', () => {
    expect(arrivalDateRule(buildShipment({ arrivalDate: null }), null)).toEqual([]);
  });
});
