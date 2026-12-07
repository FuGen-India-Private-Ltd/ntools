import { describe, it, expect, beforeEach } from 'vitest';
import {
  CalendarEvent,
  getUpcomingPriorDayAlerts,
  getNextUpcomingEvent,
  isBirthdayWishedForCurrentYear,
  markEventCompleted,
  getStoredCalendarEvents,
  saveStoredCalendarEvents,
  getHolidayForDate,
} from '../lib/calendarStorage';

// In-memory mock for Node test environment
const mockStorage: Record<string, string> = {};
globalThis.localStorage = {
  getItem: (key: string) => mockStorage[key] || null,
  setItem: (key: string, val: string) => { mockStorage[key] = val; },
  removeItem: (key: string) => { delete mockStorage[key]; },
  clear: () => { Object.keys(mockStorage).forEach((k) => delete mockStorage[k]); },
  key: (i: number) => Object.keys(mockStorage)[i] || null,
  length: 0,
};

describe('Calendar Storage & Yearly Birthday Recurrence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('correctly identifies birthday as today regardless of original birth year', () => {
    const testDate = new Date('2026-10-24T10:00:00');
    const events: CalendarEvent[] = [
      {
        id: 'bday-1',
        title: 'Arun',
        category: 'birthday',
        date: '1998-10-24', // Born in 1998
        isCompleted: false,
      },
      {
        id: 'bday-2',
        title: 'Deepa',
        category: 'birthday',
        date: '2005-10-25', // Born in 2005
        isCompleted: false,
      },
    ];

    const alerts = getUpcomingPriorDayAlerts(events, testDate);
    expect(alerts.length).toBe(2);

    const todayAlert = alerts.find((a) => a.id === 'bday-1');
    expect(todayAlert).toBeDefined();
    expect(todayAlert?.isToday).toBe(true);
    expect(todayAlert?.isTomorrow).toBe(false);
    expect(todayAlert?.date).toBe('2026-10-24');

    const tomorrowAlert = alerts.find((a) => a.id === 'bday-2');
    expect(tomorrowAlert).toBeDefined();
    expect(tomorrowAlert?.isTomorrow).toBe(true);
    expect(tomorrowAlert?.isToday).toBe(false);
    expect(tomorrowAlert?.date).toBe('2026-10-25');
  });

  it('resets birthday wished status for subsequent years', () => {
    const currentYear = 2026;
    const wishedLastYearEvent: CalendarEvent = {
      id: 'bday-past',
      title: 'Kavya',
      category: 'birthday',
      date: '1992-05-12',
      isWished: true,
      wishedDate: '2025-05-12', // Wished in 2025
    };

    expect(isBirthdayWishedForCurrentYear(wishedLastYearEvent, currentYear)).toBe(false);

    const wishedThisYearEvent: CalendarEvent = {
      id: 'bday-now',
      title: 'Kavya',
      category: 'birthday',
      date: '1992-05-12',
      isWished: true,
      wishedDate: '2026-05-12', // Wished in 2026
    };

    expect(isBirthdayWishedForCurrentYear(wishedThisYearEvent, currentYear)).toBe(true);
  });

  it('surfaces past-year birthdays in getNextUpcomingEvent for the upcoming occurrence', () => {
    const currentDate = new Date('2026-10-24T00:00:00Z');
    const events: CalendarEvent[] = [
      {
        id: 'bday-next',
        title: 'Ramesh',
        category: 'birthday',
        date: '1980-10-25', // Tomorrow
        isCompleted: false,
      },
    ];

    const upcoming = getNextUpcomingEvent(events, currentDate);
    expect(upcoming).not.toBeNull();
    expect(upcoming?.title).toContain('Ramesh');
    expect(upcoming?.isBirthday).toBe(true);
    expect(upcoming?.daysRemaining).toBe(1);
  });

  it('marks event completed and saves to storage', () => {
    const events: CalendarEvent[] = [
      {
        id: 'evt-test-1',
        title: 'Project Review',
        category: 'work',
        date: '2026-10-24',
        isCompleted: false,
      },
      {
        id: 'bday-test-1',
        title: 'Mom Birthday',
        category: 'birthday',
        date: '1970-10-24',
        isCompleted: false,
      },
    ];
    saveStoredCalendarEvents(events);

    markEventCompleted('evt-test-1');
    let stored = getStoredCalendarEvents();
    expect(stored.find((e) => e.id === 'evt-test-1')?.isCompleted).toBe(true);

    markEventCompleted('bday-test-1');
    stored = getStoredCalendarEvents();
    const bday = stored.find((e) => e.id === 'bday-test-1');
    expect(bday?.isWished).toBe(true);
    expect(bday?.wishedDate).toBeDefined();
  });

  it('validates critical Karnataka State & Bangalore Panchang festival dates', () => {
    // 2026 Mysore Dasara (Ayudha Pooja Oct 20, Vijaya Dashami Oct 21)
    const ayudha2026 = getHolidayForDate(2026, 9, 20); // 0-indexed month: 9 = October
    expect(ayudha2026?.name).toContain('Ayudha Pooja');
    const dasara2026 = getHolidayForDate(2026, 9, 21);
    expect(dasara2026?.name).toContain('Vijaya Dashami');

    // 2026 Ugadi (March 19, 2026 - Parabhava Nama Samvatsara)
    const ugadi2026 = getHolidayForDate(2026, 2, 19); // 2 = March
    expect(ugadi2026?.name).toContain('Chandramana Ugadi');
    expect(ugadi2026?.kannadaName).toContain('ಪರಾಭವ ನಾಮ ಸಂವತ್ಸರ');

    // 2026 Ganesh Chaturthi (Sept 14) & Gauri (Sept 13)
    const gauri2026 = getHolidayForDate(2026, 8, 13); // 8 = September
    expect(gauri2026?.name).toContain('Swarna Gauri');
    const ganesh2026 = getHolidayForDate(2026, 8, 14);
    expect(ganesh2026?.name).toContain('Ganesh Chaturthi');

    // 2026 Deepavali (Naraka Chaturdashi Nov 8, Balipadyami Nov 9)
    const deepavali2026 = getHolidayForDate(2026, 10, 8); // 10 = November
    expect(deepavali2026?.name).toContain('Naraka Chaturdashi');
    const bali2026 = getHolidayForDate(2026, 10, 9);
    expect(bali2026?.name).toContain('Balipadyami');

    // 2025 Official Karnataka Gazette (Ugadi March 30, Dasara Oct 2)
    const ugadi2025 = getHolidayForDate(2025, 2, 30);
    expect(ugadi2025?.name).toContain('Chandramana Ugadi');
    const dasara2025 = getHolidayForDate(2025, 9, 2);
    expect(dasara2025?.name).toContain('Vijaya Dashami');

    // 2028 Drik Panchang (Ugadi March 27, Dasara Sept 27)
    const ugadi2028 = getHolidayForDate(2028, 2, 27);
    expect(ugadi2028?.name).toContain('Chandramana Ugadi');
    expect(ugadi2028?.kannadaName).toContain('ಕೀಲಕ ನಾಮ ಸಂವತ್ಸರ');
    const dasara2028 = getHolidayForDate(2028, 8, 27); // 8 = September
    expect(dasara2028?.name).toContain('Vijaya Dashami');

    // 2030 Drik Panchang (Ugadi April 3, Dasara Oct 6)
    const ugadi2030 = getHolidayForDate(2030, 3, 3); // 3 = April
    expect(ugadi2030?.name).toContain('Chandramana Ugadi');
    expect(ugadi2030?.kannadaName).toContain('ಸಾಧಾರಣ ನಾಮ ಸಂವತ್ಸರ');
    const dasara2030 = getHolidayForDate(2030, 9, 6); // 9 = October
    expect(dasara2030?.name).toContain('Vijaya Dashami');
  });
});
