import type { ReactNode } from "react";

// Renders a small, safe subset: paragraphs, headings, "- " and "1. " lists, fenced code, **bold**, `code` and links. No HTML is ever injected.
function inline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g;
  let last = 0;

  for (const match of text.matchAll(pattern)) {
    const token = match[0];
    const at = match.index ?? 0;

    if (at > last) parts.push(text.slice(last, at));

    if (token.startsWith("**")) parts.push(<strong key={at} className="font-semibold">{token.slice(2, -2)}</strong>);
    else if (token.startsWith("`")) parts.push(<code key={at} className="rounded bg-muted px-1 py-px text-[12px]">{token.slice(1, -1)}</code>);
    else parts.push(<a key={at} href={token} target="_blank" rel="noreferrer" className="text-primary underline-offset-2 hover:underline">{token}</a>);

    last = at + token.length;
  }

  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

type Block =
  | { kind: "code"; lang: string; text: string }
  | { kind: "heading"; level: number; text: string }
  | { kind: "bullets"; items: string[] }
  | { kind: "numbers"; start: number; items: string[] }
  | { kind: "paragraph"; text: string };

const bullet = /^\s*[-*] (.*)$/;
const numbered = /^\s*(\d+)[.)] (.*)$/;

// Code fences are found first, so the blank lines inside them stay part of the code.
function parse(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^\s*```\s*([\w+-]*)\s*$/);

    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++;
      blocks.push({ kind: "code", lang: fence[1], text: body.join("\n") });
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    const heading = line.match(/^(#{1,3}) (.*)$/);

    if (heading) {
      blocks.push({ kind: "heading", level: heading[1].length, text: heading[2] });
      i++;
      continue;
    }

    if (bullet.test(line) || numbered.test(line)) {
      const ordered = numbered.test(line);
      const items: string[] = [];
      const start = ordered ? Number(line.match(numbered)![1]) : 1;

      while (i < lines.length && (ordered ? numbered : bullet).test(lines[i])) items.push(lines[i++].match(ordered ? numbered : bullet)![ordered ? 2 : 1]);
      blocks.push(ordered ? { kind: "numbers", start, items } : { kind: "bullets", items });
      continue;
    }

    const para: string[] = [];

    while (i < lines.length && lines[i].trim() && !/^\s*```/.test(lines[i]) && !bullet.test(lines[i]) && !numbered.test(lines[i]) && !/^#{1,3} /.test(lines[i])) para.push(lines[i++]);
    blocks.push({ kind: "paragraph", text: para.join("\n") });
  }

  return blocks;
}

function render(block: Block, key: number) {
  switch (block.kind) {
    case "code":
      return (
        <pre key={key} className="scrollbar-thin overflow-x-auto rounded-lg border bg-muted/70 px-3 py-2.5 text-[12px] leading-relaxed">
          <code data-lang={block.lang || undefined}>{block.text}</code>
        </pre>
      );
    case "heading":
      return (
        <p key={key} className={block.level === 1 ? "text-[15px] font-semibold" : "text-[13.5px] font-semibold"}>
          {inline(block.text)}
        </p>
      );
    case "bullets":
      return (
        <ul key={key} className="ml-5 list-disc space-y-0.5 marker:text-muted-foreground">
          {block.items.map((item, j) => <li key={j}>{inline(item)}</li>)}
        </ul>
      );
    case "numbers":
      return (
        <ol key={key} start={block.start} className="ml-5 list-decimal space-y-0.5 marker:text-muted-foreground marker:tabular-nums">
          {block.items.map((item, j) => <li key={j} className="pl-0.5">{inline(item)}</li>)}
        </ol>
      );
    case "paragraph":
      return <p key={key} className="whitespace-pre-wrap">{inline(block.text)}</p>;
  }
}

export function Markdown({ text }: { text: string }) {
  return <div className="space-y-2.5 text-[13px] leading-relaxed">{parse(text.trim()).map(render)}</div>;
}
