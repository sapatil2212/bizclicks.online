import { describe, expect, it } from 'vitest';

import { detectVertical, libraryFor } from '@/lib/whatsapp/appointment-template-library';
import { getBusinessSegment, getTerminology, isOtherBusinessType, otherBusinessCategory, otherBusinessType } from './terminology';

describe('"Other" business category', () => {
  it('saves the typed category after "Other:"', () => {
    expect(otherBusinessType('  Event   planning ')).toBe('Other: Event planning');
    expect(otherBusinessType('')).toBe('Other');
    expect(otherBusinessType('x'.repeat(200))).toHaveLength('Other: '.length + 80);
  });

  it('recognises old and new forms, and reads the typed category back', () => {
    expect(isOtherBusinessType('Other')).toBe(true);
    expect(isOtherBusinessType('other: Bakery')).toBe(true);
    expect(isOtherBusinessType('Others Ltd')).toBe(false);
    expect(isOtherBusinessType('Beauty & Personal Care')).toBe(false);
    expect(otherBusinessCategory('Other: Bakery')).toBe('Bakery');
    expect(otherBusinessCategory('Other')).toBeNull();
  });

  it('opens the general business dashboard, whatever was typed', () => {
    expect(getBusinessSegment('Other')).toBe('business');
    expect(getBusinessSegment('Other: Pet grooming and gym')).toBe('business');
    expect(getBusinessSegment('Other: Dental clinic')).toBe('business');
    // Other categories keep their own dashboards.
    expect(getBusinessSegment('Pet Services')).toBe('pet');
    expect(getBusinessSegment('Medical & Allied Health')).toBe('healthcare');
    expect(getBusinessSegment('')).toBe('business');
  });

  it('gets the general appointment templates, without clinic-only ones', () => {
    const v = detectVertical({ hasClinic: false, businessType: 'Other: Hotel bookings' });
    expect(v).toBe('other');
    const events = libraryFor(v).map((t) => t.event);
    for (const clinicOnly of ['token_confirmation', 'prescription', 'queue_status'] as const) expect(events).not.toContain(clinicOnly);
    // An Other business that set up a clinic anyway keeps the clinic wording.
    expect(detectVertical({ hasClinic: true, clinicType: 'Dental clinic', businessType: 'Other' })).toBe('dental');
  });
});

describe('Restaurant business category', () => {
  it('opens the restaurant dashboard with restaurant wording', () => {
    expect(getBusinessSegment('Restaurant')).toBe('restaurant');
    expect(getBusinessSegment('Cafe & Bakery')).toBe('restaurant');
    expect(getBusinessSegment('Cloud Kitchen')).toBe('restaurant');
    const term = getTerminology('restaurant');
    expect(term.bookingPluralLabel).toBe('Table Reservations');
    expect(term.clientLabel).toBe('Guest');
    expect(term.servicePluralLabel).toBe('Menu Items');
  });

  it('leaves the other categories where they were', () => {
    expect(getBusinessSegment('Hospitality')).toBe('hospitality');
    expect(getBusinessSegment('Other: Restaurant')).toBe('business');
    expect(getBusinessSegment('Gym & Fitness')).toBe('wellness');
    expect(getBusinessSegment('Beauty & Personal Care')).toBe('beauty');
    expect(detectVertical({ hasClinic: false, businessType: 'Restaurant' })).toBe('other');
  });
});
