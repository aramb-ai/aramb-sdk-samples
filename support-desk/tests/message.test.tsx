import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Message } from '../components/Message';

const reply = (text: string) => renderToStaticMarkup(<Message role="assistant" text={text} />);

describe('Message', () => {
  it('renders a reply with a list, a link and a script tag: formatted, and the script is only text', () => {
    const html = reply(
      'Try this:\n\n- open **Settings**\n- read [the guide](https://example.com/guide)\n\n<script>alert(1)</script>\n\nDone.',
    );
    expect(html).toContain('<ul>');
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toContain('<strong>Settings</strong>');
    expect(html).toMatch(/<a [^>]*href="https:\/\/example\.com\/guide"[^>]*>the guide<\/a>/);
    expect(html).not.toMatch(/<script/i);
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('<p>Done.</p>');
  });

  it.each(['<img src=x onerror=alert(1)>', 'Hi <b onclick="alert(1)">there</b>', '<iframe src="https://example.com"></iframe>'])(
    'never turns raw HTML into elements: %s',
    (raw) => {
      const html = reply(`- item\n\n${raw}`);
      expect(html).toContain('<li>item</li>');
      expect(html).not.toMatch(/<(img|b|iframe)\b/i);
    },
  );

  it.each([
    '[click](javascript:alert(1))',
    '[click](JaVaScRiPt:alert(1))',
    '[click](java&#115;cript:alert(1))',
    '[click](data:text/html,<script>alert(1)</script>)',
    '[click][ref]\n\n[ref]: javascript:alert(1)',
    '<javascript:alert(1)>',
  ])('shows a link with an unsafe target as plain text: %s', (markdown) => {
    const html = reply(markdown);
    expect(html).toMatch(/<p>(click|javascript:alert\(1\))<\/p>/);
    expect(html).not.toContain('<a');
  });

  it('opens links in a new tab, so a reply still streaming is not cut off', () => {
    expect(reply('[a](https://example.com)')).toContain('target="_blank" rel="noopener noreferrer"');
  });

  it('shows the alt text of an image and never loads it', () => {
    const html = reply('![a chart](https://example.com/x.png?q=secret)');
    expect(html).toContain('a chart');
    expect(html).not.toContain('example.com');
  });

  it('renders a table', () => {
    expect(reply('| Plan | Price |\n|---|---|\n| Team | 10 |')).toContain('<td>Team</td>');
  });

  it('keeps single line breaks, in text, lists and raw HTML', () => {
    expect(reply('Line one\nline two')).toMatch(/Line one<br\/>\s*line two/);
    expect(reply('- first\n  second')).toMatch(/<li>first<br\/>\s*second<\/li>/);
    expect(reply('<div>\nfoo\n</div>')).toMatch(/&lt;div&gt;<br\/>\s*foo<br\/>/);
  });

  it('leaves footnotes as text', () => {
    const html = reply('Paid yearly[^1].\n\n[^1]: Except the free plan.');
    expect(html).toContain('Paid yearly[^1].');
    expect(html).toContain('[^1]: Except the free plan.');
    expect(html).not.toMatch(/<(a|sup|section)\b/);
  });

  it('shows a reply that is too nested to format as plain text', () => {
    const nested = '- '.repeat(2000) + 'x';
    expect(reply(nested)).toBe(`<div class="message assistant"><div class="plain">${nested}</div></div>`);
  });

  it('shows what the person typed as it is', () => {
    expect(renderToStaticMarkup(<Message role="user" text="**hi** <script>x</script>" />)).toBe(
      '<div class="message user">**hi** &lt;script&gt;x&lt;/script&gt;</div>',
    );
  });
});
