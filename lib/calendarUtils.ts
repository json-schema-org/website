import moment from 'moment-timezone';
import { expandRecurringEvent } from 'node-ical';

export async function fetchRemoteICalFile(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { method: 'GET', mode: 'no-cors' });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.text();
  } catch (error) {
    console.error('Error fetching iCal file:', error);
    return null;
  }
}

export function printEventsForNextWeeks(
  icalData: { [x: string]: any },
  now = new Date(),
) {
  const arrayDates = [];
  if (!icalData) {
    console.error('iCal data is empty or invalid.');
    return;
  }

  // Calculate the range of dates for the next 12 weeks from today
  const today = moment(now).startOf('day');
  const nextTwelveWeeksEnd = moment(now).add(12, 'weeks').endOf('day');

  // Loop through the events in the iCal data
  for (const k in icalData) {
    const event = icalData[k];

    if (event.type === 'VEVENT') {
      const title = event.summary;

      const timezoneL = moment.tz.guess(); // Default to UTC if timezone information is not provided

      const startDate = moment.tz(event.start, timezoneL);

      // Complicated case - if an RRULE exists, handle multiple recurrences of the event.
      if (event.rrule !== undefined) {
        const occurrences = expandRecurringEvent(event, {
          from: today.toDate(),
          to: nextTwelveWeeksEnd.toDate(),
        });

        // Loop through the set of date entries to see which recurrences should be printed.
        for (const occurrence of occurrences) {
          const utcDate = moment.utc(occurrence.start);

          const time = utcDate.format('MMMM Do YYYY, HH:mm');
          const day = utcDate.format('D');
          const parsedStartDate = utcDate.format('YYYY-MM-DD HH:mm:ss');
          arrayDates.push({
            title: occurrence.summary,
            time,
            day,
            timezone: 'UTC',
            parsedStartDate,
          });
        }
      } else {
        // Simple case - no recurrences, just print out the calendar event.
        if (startDate.isBetween(today, nextTwelveWeeksEnd, undefined, '[]')) {
          const utcDate = startDate.utc();

          const time = utcDate.format('MMMM Do YYYY, HH:mm');
          const day = utcDate.format('D');
          const parsedStartDate = utcDate.format('YYYY-MM-DD HH:mm:ss');
          arrayDates.push({
            title,
            time,
            day,
            timezone: 'UTC',
            parsedStartDate,
          });
        }
      }
    }
  }

  arrayDates.sort(
    (x, y) =>
      new Date(x.parsedStartDate).getTime() -
      new Date(y.parsedStartDate).getTime(),
  );

  return arrayDates;
}
