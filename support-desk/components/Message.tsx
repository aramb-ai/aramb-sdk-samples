import { memo } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

const components: Components = {
  // A new tab: leaving the page would cut off a reply that is still streaming.
  a: ({ href, title, children }) => (
    <a href={href} title={title} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
  // Only the alt text: loading an image would call whatever host the reply names.
  img: ({ alt }) => alt,
};

/**
 * One chat bubble. A reply is markdown; react-markdown shows raw HTML in it as
 * text and drops link targets such as `javascript:`, so nothing in a reply can
 * run. What the person typed is shown as it is.
 *
 * Memoised, so a streamed chunk re-parses only the reply it belongs to.
 */
export const Message = memo(function Message({ role, text }: { role: 'user' | 'assistant'; text: string }) {
  return (
    <div className={`message ${role}`}>
      {role === 'assistant' ? (
        <Markdown remarkPlugins={[remarkGfm]} components={components}>
          {text}
        </Markdown>
      ) : (
        text
      )}
    </div>
  );
});
