import type { ReactNode } from "react";

// Renders a small, safe subset: paragraphs, "- " lists, **bold**, `code` and links. No HTML is ever injected.
function inline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g;
  let last = 0;

  for (const match of text.matchAll(pattern)) {
    const token = match[0];
    const at = match.index ?? 0;

    if (at > last) parts.push(text.slice(last, at));

    if (token.startsWith("**")) parts.push(<strong key={at}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith("`")) parts.push(<code key={at} className="rounded bg-muted px-1 text-[12px]">{token.slice(1, -1)}</code>);
    else parts.push(<a key={at} href={token} target="_blank" rel="noreferrer" className="text-primary underline-offset-2 hover:underline">{token}</a>);

    last = at + token.length;
  }

  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export function Markdown({ text }: { text: string }) {
  const blocks = text.trim().split(/\n{2,}/);

  return (
    <div className="space-y-2 text-[13px] leading-relaxed">
      {blocks.map((block, i) => {
        const lines = block.split("\n");

        if (lines.every((l) => /^\s*[-*] /.test(l))) {
          return (
            <ul key={i} className="ml-4 list-disc space-y-0.5">
              {lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-*] /, ""))}</li>)}
            </ul>
          );
        }

        return <p key={i} className="whitespace-pre-wrap">{inline(block)}</p>;
      })}
    </div>
  );
}
