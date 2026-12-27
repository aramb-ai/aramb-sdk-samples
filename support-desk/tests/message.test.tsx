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
  ])('drops an unsafe link target: %s', (markdown) => {
    const html = reply(markdown);
    expect(html).toContain('<a ');
    expect(html).not.toMatch(/href="[^"]+"/);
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

  it('shows what the person typed as it is', () => {
    expect(renderToStaticMarkup(<Message role="user" text="**hi** <script>x</script>" />)).toBe(
      '<div class="message user">**hi** &lt;script&gt;x&lt;/script&gt;</div>',
    );
  });
});
