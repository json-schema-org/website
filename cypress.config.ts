import { defineConfig } from 'cypress';
import { parseICS } from 'node-ical';
import { printEventsForNextWeeks } from './lib/calendarUtils';

export default defineConfig({
  component: {
    devServer: {
      framework: 'next',
      bundler: 'webpack',
    },
    specPattern: 'cypress/components/**/*.cy.{js,jsx,ts,tsx}',
    setupNodeEvents(on, config) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require('@cypress/code-coverage/task')(on, config);
      on('task', {
        expandCalendarFixture({ ics, now }: { ics: string; now: string }) {
          return printEventsForNextWeeks(parseICS(ics), new Date(now)) ?? [];
        },
      });
      return config;
    },
  },
  e2e: {
    setupNodeEvents(on, config) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require('@cypress/code-coverage/task')(on, config);
      return config;
    },
  },
});
