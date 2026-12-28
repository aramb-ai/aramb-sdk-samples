import { Component, memo, type ReactNode } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';

const components: Components = {
  // A new tab: leaving the page would cut off a reply that is still streaming.
  // react-markdown empties an unsafe target; such a link is shown as its text.
  a: ({ href, title, children }) =>
    href ? (
      <a href={href} title={title} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      children
    ),
  // Only the alt text: loading an image would call whatever host the reply names.
  img: ({ alt }) => alt,
};

/**
 * Syntax that stays text. Raw HTML must never become elements. Footnote links
 * point inside the page, and their ids would repeat from one reply to the next.
 */
const DISABLED = ['htmlFlow', 'htmlText', 'gfmFootnoteDefinition', 'gfmFootnoteCall', 'gfmPotentialFootnoteCall'];

function disableSyntax(this: { data: () => object }) {
  const data: { micromarkExtensions?: object[] } = this.data();
  (data.micromarkExtensions ??= []).push({ disable: { null: DISABLED } });
}

/** A reply's markdown as elements. Raw HTML in it is shown as text. */
export const ReplyMarkdown = memo(function ReplyMarkdown({ text }: { text: string }) {
  return (
    <Markdown remarkPlugins={[remarkGfm, disableSyntax, remarkBreaks]} components={components}>
      {text}
    </Markdown>
  );
});

/** A reply as it was sent, unformatted. */
export function PlainReply({ text }: { text: string }) {
  return <div className="plain">{text}</div>;
}

/** Shows the reply as plain text when formatting it throws. React logs the error. */
export class ReplyBoundary extends Component<{ text: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <PlainReply text={this.props.text} /> : this.props.children;
  }
}
