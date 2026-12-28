import { memo, useDeferredValue } from 'react';
import { canFormat } from '@/lib/reply-limits';
import { PlainReply, ReplyBoundary, ReplyMarkdown } from './ReplyMarkdown';

/**
 * One chat bubble. A reply is formatted as markdown, or shown as plain text
 * when it is too large or too nested to format, or formatting it fails. What
 * the person typed is shown as it is.
 *
 * Memoised, so a streamed chunk re-parses only the reply it belongs to.
 */
export const Message = memo(function Message({ role, text }: { role: 'user' | 'assistant'; text: string }) {
  return <div className={`message ${role}`}>{role === 'assistant' ? <Reply text={text} /> : text}</div>;
});

function Reply({ text }: { text: string }) {
  // While chunks arrive faster than they can be formatted, React skips to the latest text.
  const shown = useDeferredValue(text);
  if (!canFormat(shown)) return <PlainReply text={shown} />;
  return (
    <ReplyBoundary text={shown}>
      <ReplyMarkdown text={shown} />
    </ReplyBoundary>
  );
}
