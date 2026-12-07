import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Markdown } from "@/components/Markdown";

const html = (text: string) => renderToStaticMarkup(<Markdown text={text} />);

function hrefs(markup: string): string[] {
  return [...markup.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
}

describe("Markdown", () => {
  it("renders the supported subset", () => {
    const out = html("# Title\n\nSome **bold** and `code`.\n\n- one\n- two\n\n3. three\n\n```ts\nconst a = 1;\n```");

    expect(out).toContain("<strong");
    expect(out).toContain("<code");
    expect(out).toContain("<ul");
    expect(out).toContain('<ol start="3"');
    expect(out).toContain('data-lang="ts"');
  });

  it("links only http and https URLs, opening them safely", () => {
    const out = html("See https://example.com/a?b=1 and http://example.org");

    expect(hrefs(out)).toEqual(["https://example.com/a?b=1", "http://example.org"]);
    expect(out).toContain('rel="noreferrer"');
  });

  it.each([
    "javascript:alert(1)",
    "[click](javascript:alert(1))",
    "JaVaScRiPt:alert(1)",
    "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
    "vbscript:msgbox(1)",
    "<a href=\"javascript:alert(1)\">x</a>",
  ])("never makes a link out of %s", (text) => {
    const out = html(text);

    expect(hrefs(out)).toEqual([]);
    expect(out).not.toContain("<a ");
  });

  it.each([
    "<script>alert(1)</script>",
    "<img src=x onerror=alert(1)>",
    "**<b onclick=alert(1)>bold</b>**",
    "`<iframe src=https://evil.example>`",
    "```\n<script>alert(1)</script>\n```",
    "- <svg onload=alert(1)>",
  ])("shows HTML as text: %s", (text) => {
    const out = html(text);

    expect(out).not.toMatch(/<(script|img|iframe|svg|b)[\s>]/);
    expect(out).toContain("&lt;");
  });

  it("can't break out of a link's href", () => {
    const out = html('https://example.com/"onmouseover="alert(1)');

    expect(out).not.toMatch(/\sonmouseover=/);
    expect(hrefs(out)[0]).toMatch(/^https:\/\/example\.com\//);
  });
});
