import moment from 'moment-timezone';
import {
  fetchRemoteICalFile,
  printEventsForNextWeeks,
} from '../../lib/calendarUtils';

describe('calendarUtils', () => {
  describe('fetchRemoteICalFile', () => {
    const testUrl = 'https://example.com/calendar.ics';

    it('returns iCal text when fetch resolves with ok response', () => {
      const sampleIcs = 'BEGIN:VCALENDAR\nEND:VCALENDAR';
      const fetchStub = cy.stub(window, 'fetch').resolves({
        ok: true,
        status: 200,
        text: () => Promise.resolve(sampleIcs),
      } as unknown as Response);

      cy.wrap(fetchRemoteICalFile(testUrl)).then((result) => {
        expect(result).to.equal(sampleIcs);
        expect(fetchStub).to.have.been.calledOnceWithExactly(testUrl, {
          method: 'GET',
          mode: 'no-cors',
        });
      });
    });

    it('logs error and returns null when response is not ok', () => {
      cy.stub(window, 'fetch').resolves({
        ok: false,
        status: 500,
      } as unknown as Response);
      const errorSpy = cy.spy(console, 'error');

      cy.wrap(fetchRemoteICalFile(testUrl)).then((result) => {
        expect(result).to.be.null;
        expect(errorSpy).to.have.been.calledWithMatch(
          'Error fetching iCal file:',
        );
      });
    });

    it('logs error and returns null when fetch rejects', () => {
      cy.stub(window, 'fetch').rejects(new Error('Network failure'));
      const errorSpy = cy.spy(console, 'error');

      cy.wrap(fetchRemoteICalFile(testUrl)).then((result) => {
        expect(result).to.be.null;
        expect(errorSpy).to.have.been.calledWithMatch(
          'Error fetching iCal file:',
        );
      });
    });
  });

  describe('printEventsForNextWeeks', () => {
    beforeEach(() => {
      // Freeze time to 2026-01-01T12:00:00Z for deterministic 12-week window checks
      cy.clock(Date.UTC(2026, 0, 1, 12, 0, 0), ['Date']);
      cy.stub(moment.tz, 'guess').returns('UTC');
    });

    it('logs an error and returns undefined when icalData is falsy', () => {
      const errorSpy = cy.spy(console, 'error');
      const result = printEventsForNextWeeks(
        null as unknown as Record<string, unknown>,
      );

      expect(result).to.be.undefined;
      expect(errorSpy).to.have.been.calledWithExactly(
        'iCal data is empty or invalid.',
      );
    });

    it('ignores non-VEVENT entries and returns empty array for empty calendar', () => {
      const icalData = {
        vcal: { type: 'VCALENDAR' },
        todo: { type: 'VTODO', summary: 'Not an event' },
      };

      expect(printEventsForNextWeeks(icalData)).to.deep.equal([]);
    });

    it('includes non-recurring VEVENT within the next 12 weeks and excludes out-of-range events', () => {
      const icalData = {
        pastEvent: {
          type: 'VEVENT',
          summary: 'Past Meeting',
          start: new Date('2025-12-31T23:59:59Z'),
        },
        inRangeEvent: {
          type: 'VEVENT',
          summary: 'Office Hours',
          start: new Date('2026-01-15T15:30:00Z'),
        },
        farFutureEvent: {
          type: 'VEVENT',
          summary: 'Next Year Meeting',
          start: new Date('2026-06-01T10:00:00Z'),
        },
      };

      const events = printEventsForNextWeeks(icalData);
      expect(events).to.deep.equal([
        {
          title: 'Office Hours',
          time: 'January 15th 2026, 15:30',
          day: '15',
          timezone: 'UTC',
          parsedStartDate: '2026-01-15 15:30:00',
        },
      ]);
    });

    it('handles recurring VEVENTs with rrule and timezone offset differences', () => {
      const startWithTz = Object.assign(new Date('2026-01-05T15:00:00Z'), {
        tz: 'America/New_York',
      });
      const outOfRangeRecurrence = new Date('2026-06-01T15:00:00Z');
      const inRangeRecurrence1 = new Date('2026-01-12T15:00:00Z');
      const inRangeRecurrence2 = new Date('2026-01-05T15:00:00Z');

      const icalData = {
        recurringWithTz: {
          type: 'VEVENT',
          summary: 'Community Call',
          start: startWithTz,
          rrule: {
            between: () => [
              inRangeRecurrence1,
              outOfRangeRecurrence,
              inRangeRecurrence2,
            ],
          },
        },
      };

      const events = printEventsForNextWeeks(icalData);
      expect(events).to.have.length(2);
      expect(events?.[0].title).to.equal('Community Call');
      expect(events?.[0].timezone).to.equal('UTC');
      expect(new Date(events![0].parsedStartDate).getTime()).to.be.lessThan(
        new Date(events![1].parsedStartDate).getTime(),
      );
    });

    it('handles recurring VEVENTs without timezone offset difference and sorts all events chronologically', () => {
      const startUtc = Object.assign(new Date('2026-01-03T10:00:00Z'), {
        tz: 'UTC',
      });

      const icalData = {
        laterSingle: {
          type: 'VEVENT',
          summary: 'Later Single Event',
          start: new Date('2026-01-20T09:00:00Z'),
        },
        earlierRecurring: {
          type: 'VEVENT',
          summary: 'Earlier Recurring Event',
          start: startUtc,
          rrule: {
            between: () => [new Date('2026-01-10T10:00:00Z')],
          },
        },
      };

      const events = printEventsForNextWeeks(icalData);
      expect(events).to.deep.equal([
        {
          title: 'Earlier Recurring Event',
          time: 'January 10th 2026, 10:00',
          day: '10',
          timezone: 'UTC',
          parsedStartDate: '2026-01-10 10:00:00',
        },
        {
          title: 'Later Single Event',
          time: 'January 20th 2026, 09:00',
          day: '20',
          timezone: 'UTC',
          parsedStartDate: '2026-01-20 09:00:00',
        },
      ]);
    });
  });
});
