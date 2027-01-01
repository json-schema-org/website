import path from 'path';
import { defineConfig } from 'cypress';

const fsMock = path.resolve(__dirname, 'cypress/support/fs-mock.ts');

// next.config.js reads this while compiling component tests and swaps in
// cypress/support/StyledMarkdownStub.tsx. Set before the dev server starts.
process.env.CYPRESS_COMPONENT_TEST = '1';

export default defineConfig({
  component: {
    devServer: {
      framework: 'next',
      bundler: 'webpack',
      webpackConfig: {
        resolve: {
          alias: {
            fs: fsMock,
          },
          fallback: {
            fs: fsMock,
          },
        },
      },
    },
    specPattern: 'cypress/components/**/*.cy.{js,jsx,ts,tsx}',
    setupNodeEvents(on, config) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require('@cypress/code-coverage/task')(on, config);
      return config;
    },
  },
  e2e: {
    baseUrl: 'http://localhost:3000',
    setupNodeEvents(on, config) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require('@cypress/code-coverage/task')(on, config);
      return config;
    },
  },
});
