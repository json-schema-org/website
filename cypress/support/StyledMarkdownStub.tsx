import React from 'react';

// Component tests replace ~/components/StyledMarkdown with this stand-in.
// Rendering the real renderer would pull its untested dependencies into coverage.
export default function StyledMarkdown({ markdown }: { markdown?: string }) {
  if (!markdown) return null;
  return <div data-testid='styled-markdown'>{markdown}</div>;
}
