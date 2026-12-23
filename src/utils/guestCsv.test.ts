import { describe, expect, it } from 'vitest';
import { makeGuest } from '@/test/fixtures';
import { guestsToCsv, MAX_IMPORT_ROWS, parseGuestCsv } from '@/utils/guestCsv';

describe('guest CSV', () => {
  it('round-trips an export back into importable guests', () => {
    const guest = makeGuest({
      fullName: 'Guest One',
      phone: '+60123456789',
      side: 'groom',
      category: 'colleagues',
      companions: 2,
      rsvpStatus: 'attending',
      invitationStatus: 'sent',
      dietaryRequirements: 'Vegetarian',
      privateNotes: 'Seat near the front',
    });
    const result = parseGuestCsv(guestsToCsv([guest]));
    expect(result.errors).toEqual([]);
    expect(result.guests).toEqual([
      {
        fullName: 'Guest One',
        phone: '+60123456789',
        email: '',
        side: 'groom',
        category: 'colleagues',
        companions: 2,
        rsvpStatus: 'attending',
        invitationStatus: 'sent',
        dietaryRequirements: 'Vegetarian',
        privateNotes: 'Seat near the front',
      },
    ]);
  });

  it('accepts header aliases and label variants, with defaults for missing values', () => {
    const result = parseGuestCsv("Nama,Telefon,Side\nGuest Two,0123456789,Groom's side\nGuest Three,,");
    expect(result.errors).toEqual([]);
    expect(
      result.guests.map((guest) => [guest.fullName, guest.side, guest.category, guest.rsvpStatus]),
    ).toEqual([
      ['Guest Two', 'groom', 'others', 'pending'],
      ['Guest Three', 'bride', 'others', 'pending'],
    ]);
  });

  it('reports invalid lines with their line numbers and keeps the rest', () => {
    const result = parseGuestCsv(
      'Full name,Email,Side\nGood Guest,,\n,missing@example.test,\nBad Email,nope,\nOdd Side,,uncle',
    );
    expect(result.guests.map((guest) => guest.fullName)).toEqual(['Good Guest']);
    expect(result.errors.map((error) => error.line)).toEqual([3, 4, 5]);
  });

  it('requires a name column', () => {
    expect(parseGuestCsv('Phone\n0123').errors[0]?.message).toMatch(/Full name/);
  });

  it('rejects files that are too large', () => {
    const rows = Array.from({ length: MAX_IMPORT_ROWS + 1 }, (_, index) => `Guest ${String(index)}`);
    expect(parseGuestCsv(`Name\n${rows.join('\n')}`).errors[0]?.message).toMatch(/at most/);
  });
});
