import moment from 'moment-timezone';

export const JSON_SCHEMA_CALENDAR_ICAL_URL =
  'https://calendar.google.com/calendar/ical/info%40json-schema.org/public/basic.ics';

export interface CalendarEvent {
  title: string;
  time: string;
  day: string;
  timezone: string;
  parsedStartDate: string;
}

export async function fetchRemoteICalFile(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { method: 'GET' });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.text();
  } catch (error) {
    console.error('Error fetching iCal file:', error);
    return null;
  }
}

function formatCalendarEvent(title: string, date: Date): CalendarEvent {
  const utcDate = moment.utc(date);
  return {
    title,
    time: utcDate.format('MMMM Do YYYY, HH:mm'),
    day: utcDate.format('D'),
    timezone: 'UTC',
    parsedStartDate: utcDate.format('YYYY-MM-DD HH:mm:ss'),
  };
}

function resolveRecurringOccurrenceDate(
  occurrenceDate: Date,
  eventTz?: string,
): Date {
  if (!eventTz) {
    return occurrenceDate;
  }

  const localTimezone = moment.tz.guess();
  const eventOffset = moment.tz(eventTz).utcOffset();
  const localOffset = moment.tz(localTimezone).utcOffset();
  const offsetDifference = localOffset - eventOffset;
  const dateTimezone = moment.tz.zone(eventTz);

  let offset = 0;
  if (dateTimezone && offsetDifference !== 0) {
    offset =
      offsetDifference - dateTimezone.utcOffset(occurrenceDate.getTime());
  }

  return moment(occurrenceDate).subtract(offset, 'minutes').toDate();
}

export function printEventsForNextWeeks(
  icalData: { [x: string]: any } | null | undefined,
  referenceDate: Date = new Date(),
): CalendarEvent[] {
  const arrayDates: CalendarEvent[] = [];
  if (!icalData) {
    console.error('iCal data is empty or invalid.');
    return arrayDates;
  }

  // Calculate the range of dates for the next 12 weeks from the current time
  const now = moment(referenceDate);
  const nextTwelveWeeksEnd = moment(referenceDate)
    .add(12, 'weeks')
    .endOf('day');
  const rruleWindowStart = moment(now).subtract(1, 'day').toDate();
  const rruleWindowEnd = moment(nextTwelveWeeksEnd).add(1, 'day').toDate();

  for (const k in icalData) {
    const event = icalData[k];

    if (event?.type === 'VEVENT') {
      const title = event.summary;

      if (event.rrule !== undefined) {
        const dates = event.rrule.between(
          rruleWindowStart,
          rruleWindowEnd,
          true,
        );

        for (const date of dates) {
          const adjustedDate = resolveRecurringOccurrenceDate(
            date,
            event.start?.tz,
          );
          if (
            moment(adjustedDate).isBetween(
              now,
              nextTwelveWeeksEnd,
              undefined,
              '[]',
            )
          ) {
            arrayDates.push(formatCalendarEvent(title, adjustedDate));
          }
        }
      } else if (
        moment(event.start).isBetween(now, nextTwelveWeeksEnd, undefined, '[]')
      ) {
        arrayDates.push(formatCalendarEvent(title, event.start));
      }
    }
  }

  arrayDates.sort(
    (x, y) =>
      moment.utc(x.parsedStartDate, 'YYYY-MM-DD HH:mm:ss').valueOf() -
      moment.utc(y.parsedStartDate, 'YYYY-MM-DD HH:mm:ss').valueOf(),
  );

  return arrayDates;
}
