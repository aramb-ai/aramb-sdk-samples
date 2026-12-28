import { describe, expect, it } from 'vitest';
import { canFormat } from '../lib/reply-limits';

describe('canFormat', () => {
  it.each([
    ['a very long reply', 'word '.repeat(2001)],
    ['deep lists', '- '.repeat(1000) + 'x'],
    ['deep numbered lists', '1. '.repeat(1000) + 'x'],
    ['deep quotes', 'ok\n\n' + '>'.repeat(5000)],
    ['nested images', '!['.repeat(1000) + 'a' + '](b)'.repeat(1000)],
    ['nested emphasis', '**a *b '.repeat(500) + 'c* d**'.repeat(500)],
    ['a wide table, padded in every row', `${'|a'.repeat(1600)}|\n${'|-'.repeat(1600)}|\n${'|1|2|\n'.repeat(500)}`],
  ])('refuses %s', (_name, text) => {
    expect(canFormat(text)).toBe(false);
  });

  it('accepts an ordinary long reply', () => {
    const section =
      '## Plans\n\n- **Team**: see [the guide](https://example.com)\n  - up to *five* people\n    1. invite them\n\n> A note\n\n' +
      '| Plan | Price |\n|---|---|\n| Team | 10 |\n\n```\nsome_snake_case[0] = a * b\n```\n\n';
    expect(canFormat(section.repeat(40))).toBe(true);
  });
});
