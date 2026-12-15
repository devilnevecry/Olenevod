import { describe, expect, it } from "vitest";
import { entitiesToHtml } from "../src/postFormat.js";

describe("entitiesToHtml (Telegram entities -> HTML)", () => {
  it("escapes plain text without entities", () => {
    expect(entitiesToHtml("a < b & c > d")).toBe("a &lt; b &amp; c &gt; d");
    expect(entitiesToHtml("plain", [])).toBe("plain");
    expect(entitiesToHtml("plain", null)).toBe("plain");
    expect(entitiesToHtml("")).toBe("");
  });

  it("bold", () => {
    expect(entitiesToHtml("Жирный пост", [{ type: "bold", offset: 0, length: 6 }])).toBe("<b>Жирный</b> пост");
  });

  it("italic inside bold, and bold continuing past it", () => {
    const html = entitiesToHtml("Жирный пост", [
      { type: "bold", offset: 0, length: 11 },
      { type: "italic", offset: 0, length: 6 }
    ]);
    expect(html).toBe("<b><i>Жирный</i></b><b> пост</b>");
  });

  it("text link with escaped quotes in URL", () => {
    const html = entitiesToHtml("Купить тут", [
      { type: "text_link", offset: 7, length: 4, url: 'https://olenevod.ru/?a="1"&b=2' }
    ]);
    expect(html).toBe('Купить <a href="https://olenevod.ru/?a=&quot;1&quot;&amp;b=2">тут</a>');
  });

  it("code escapes markup inside", () => {
    expect(entitiesToHtml("x < y", [{ type: "code", offset: 0, length: 5 }])).toBe("<code>x &lt; y</code>");
  });

  it("spoiler, underline, strikethrough", () => {
    expect(entitiesToHtml("секрет", [{ type: "spoiler", offset: 0, length: 6 }])).toBe("<tg-spoiler>секрет</tg-spoiler>");
    expect(entitiesToHtml("подчёркнуто", [{ type: "underline", offset: 0, length: 11 }])).toBe("<u>подчёркнуто</u>");
    expect(entitiesToHtml("зачёркнуто", [{ type: "strikethrough", offset: 0, length: 10 }])).toBe("<s>зачёркнуто</s>");
  });

  it("blockquote and pre with language", () => {
    expect(entitiesToHtml("цитата", [{ type: "blockquote", offset: 0, length: 6 }])).toBe("<blockquote>цитата</blockquote>");
    expect(entitiesToHtml("code()", [{ type: "pre", offset: 0, length: 6, language: "ts" }])).toBe('<pre language="ts">code()</pre>');
  });

  it("offsets are UTF-16 units (emoji before bold)", () => {
    // "🔥" is a surrogate pair (2 UTF-16 units) + space => bold starts at 3.
    expect(entitiesToHtml("🔥 Жирный", [{ type: "bold", offset: 3, length: 6 }])).toBe("🔥 <b>Жирный</b>");
  });

  it("mention/url/hashtag entities stay plain text", () => {
    const html = entitiesToHtml("@shop #оленина https://olenevod.ru", [
      { type: "mention", offset: 0, length: 5 },
      { type: "hashtag", offset: 6, length: 8 },
      { type: "url", offset: 15, length: 18 }
    ]);
    expect(html).toBe("@shop #оленина https://olenevod.ru");
  });

  it("out-of-range entities are ignored safely", () => {
    expect(entitiesToHtml("hi", [{ type: "bold", offset: 50, length: 10 }])).toBe("hi");
    expect(entitiesToHtml("hi", [{ type: "bold", offset: 0, length: 999 }])).toBe("<b>hi</b>");
  });
});
