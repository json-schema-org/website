const path = require('path');
const webpack = require('webpack');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'export',
  pageExtensions: ['page.tsx'],
  images: {
    unoptimized: true,
  },
  webpack: (config, { dev, isServer }) => {
    if (dev && !isServer) {
      config.module.rules.push({
        test: /\.(js|jsx|ts|tsx)$/,
        exclude: /node_modules/,
        use: [
          {
            loader: 'babel-loader',
            options: {
              presets: ['next/babel'],
              plugins: ['istanbul'],
            },
          },
        ],
      });
    }

    const fileLoaderRule = config.module.rules.find((rule) =>
      rule.test?.test?.('.svg'),
    );

    config.module.rules.push(
      {
        ...fileLoaderRule,
        test: /\.svg$/i,
        resourceQuery: /url/, // *.svg?url
      },

      {
        test: /\.svg$/i,
        issuer: fileLoaderRule.issuer,
        resourceQuery: { not: [...fileLoaderRule.resourceQuery.not, /url/] },
        use: ['@svgr/webpack'],
      },
    );

    fileLoaderRule.exclude = /\.svg$/i;

    // The tool dialog imports StyledMarkdown. Rendering the real renderer
    // pulls components that are not part of the covered set into component
    // tests, so those tests substitute a stand-in.
    if (process.env.CYPRESS_COMPONENT_TEST === '1') {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(
          /[/\\]components[/\\]StyledMarkdown(\.tsx)?$/,
          path.join(__dirname, 'cypress/support/StyledMarkdownStub.tsx'),
        ),
      );
    }

    return config;
  },
};

module.exports = nextConfig;

