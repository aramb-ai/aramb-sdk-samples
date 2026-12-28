// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ReplyBoundary, ReplyMarkdown } from '../components/ReplyMarkdown';

beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Error boundaries work only in a real client render, so this one needs a DOM.
it('shows the plain text when formatting throws, and the rest of the page stays', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const nested = '>'.repeat(10_000) + ' x';
  const page = document.createElement('div');
  const root = createRoot(page);
  await act(async () =>
    root.render(
      <>
        <p>before</p>
        <ReplyBoundary text={nested}>
          <ReplyMarkdown text={nested} />
        </ReplyBoundary>
      </>,
    ),
  );
  expect(logged.mock.calls.flat().some((arg) => arg instanceof RangeError)).toBe(true);
  expect(page.querySelector('p')?.textContent).toBe('before');
  expect(page.querySelector('.plain')?.textContent).toBe(nested);
  await act(async () => root.unmount());
}, 30_000);
