import moment from 'moment-timezone';
import {
  JSON_SCHEMA_CALENDAR_ICAL_URL,
  fetchRemoteICalFile,
  printEventsForNextWeeks,
} from '~/lib/calendarUtils';

describe('calendarUtils', () => {
  const referenceDate = new Date('2026-12-09T12:00:00.000Z');

  describe('fetchRemoteICalFile', () => {
    it('returns iCal text when fetch succeeds', () => {
      cy.stub(window, 'fetch').resolves({
        ok: true,
        text: () => Promise.resolve('BEGIN:VCALENDAR\nEND:VCALENDAR'),
      } as Response);

      cy.wrap(fetchRemoteICalFile(JSON_SCHEMA_CALENDAR_ICAL_URL)).should(
        'equal',
        'BEGIN:VCALENDAR\nEND:VCALENDAR',
      );
    });

    it('returns null when HTTP response is not ok', () => {
      cy.stub(window, 'fetch').resolves({
        ok: false,
        status: 404,
      } as Response);

      cy.wrap(fetchRemoteICalFile(JSON_SCHEMA_CALENDAR_ICAL_URL)).should(
        'equal',
        null,
      );
    });

    it('returns null when fetch throws a network error', () => {
      cy.stub(window, 'fetch').rejects(new Error('Network error'));

      cy.wrap(fetchRemoteICalFile(JSON_SCHEMA_CALENDAR_ICAL_URL)).should(
        'equal',
        null,
      );
    });
  });

  describe('printEventsForNextWeeks', () => {
    it('returns an empty array for null or undefined data', () => {
      expect(printEventsForNextWeeks(null, referenceDate)).to.deep.equal([]);
      expect(printEventsForNextWeeks(undefined, referenceDate)).to.deep.equal(
        [],
      );
    });

    it('ignores non-VEVENT entries and filters out past and out-of-range events', () => {
      const icalData = {
        empty: null,
        tz: { type: 'VTIMEZONE' },
        pastEvent: {
          type: 'VEVENT',
          summary: 'Past Meeting',
          start: new Date('2026-12-08T18:00:00.000Z'),
        },
        sameDayPastEvent: {
          type: 'VEVENT',
          summary: 'Earlier Today Meeting',
          start: new Date('2026-12-09T10:00:00.000Z'),
        },
        farFutureEvent: {
          type: 'VEVENT',
          summary: 'Next Year Meeting',
          start: new Date('2027-06-01T18:00:00.000Z'),
        },
        laterUpcomingEvent: {
          type: 'VEVENT',
          summary: 'Later Upcoming Meeting',
          start: new Date('2026-12-21T21:00:00.000Z'),
        },
        firstUpcomingEvent: {
          type: 'VEVENT',
          summary: 'Weekly Office Hours',
          start: new Date('2026-12-15T18:00:00.000Z'),
        },
      };

      const result = printEventsForNextWeeks(icalData, referenceDate);

      expect(result).to.deep.equal([
        {
          title: 'Weekly Office Hours',
          time: 'December 15th 2026, 18:00',
          day: '15',
          timezone: 'UTC',
          parsedStartDate: '2026-12-15 18:00:00',
        },
        {
          title: 'Later Upcoming Meeting',
          time: 'December 21st 2026, 21:00',
          day: '21',
          timezone: 'UTC',
          parsedStartDate: '2026-12-21 21:00:00',
        },
      ]);
    });

    it('handles recurring events without timezone and excludes past occurrences', () => {
      const icalData = {
        recurringNoTz: {
          type: 'VEVENT',
          summary: 'Recurring Sync',
          start: new Date('2026-12-01T15:00:00.000Z'),
          rrule: {
            between: () => [
              new Date('2026-12-08T18:00:00.000Z'),
              new Date('2026-12-15T18:00:00.000Z'),
            ],
          },
        },
      };

      const result = printEventsForNextWeeks(icalData, referenceDate);

      expect(result).to.deep.equal([
        {
          title: 'Recurring Sync',
          time: 'December 15th 2026, 18:00',
          day: '15',
          timezone: 'UTC',
          parsedStartDate: '2026-12-15 18:00:00',
        },
      ]);
    });

    it('applies non-zero timezone offset differences without crashing or passing undefined', () => {
      cy.stub(moment.tz, 'guess').returns('UTC');

      const icalData = {
        recurringWithTz: {
          type: 'VEVENT',
          summary: 'Office Hours',
          start: Object.assign(new Date('2026-12-01T18:00:00.000Z'), {
            tz: 'America/Los_Angeles',
          }),
          rrule: {
            between: () => [new Date('2026-12-15T18:00:00.000Z')],
          },
        },
        recurringSameTz: {
          type: 'VEVENT',
          summary: 'UTC Sync',
          start: Object.assign(new Date('2026-12-01T16:00:00.000Z'), {
            tz: 'UTC',
          }),
          rrule: {
            between: () => [new Date('2026-12-16T16:00:00.000Z')],
          },
        },
      };

      const result = printEventsForNextWeeks(icalData, referenceDate);
      expect(result).to.have.length(2);
      expect(result[0].title).to.equal('Office Hours');
      expect(result[1].title).to.equal('UTC Sync');
    });
  });
});
