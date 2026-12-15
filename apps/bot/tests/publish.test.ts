import { describe, expect, it } from "vitest";
import { buildChannelPost } from "../src/publish.js";

describe("buildChannelPost", () => {
  it("photo post carries the HTML caption (regression: caption was dropped)", () => {
    const call = buildChannelPost("@olenevod_shop", {
      textHtml: "<b>Жирный</b> текст поста",
      photoFileId: "tg-file-1"
    });
    expect(call.method).toBe("sendPhoto");
    if (call.method !== "sendPhoto") return;
    expect(call.photo).toBe("tg-file-1");
    expect(call.other.caption).toBe("<b>Жирный</b> текст поста");
    expect(call.other.parse_mode).toBe("HTML");
    expect(call.other.reply_markup).toBeUndefined();
  });

  it("photo post with buttons keeps caption and inline keyboard", () => {
    const buttons = [[{ text: "Купить", url: "https://olenevod.ru" }]];
    const call = buildChannelPost("@olenevod_shop", {
      textHtml: "Текст",
      photoFileId: "tg-file-2",
      buttons
    });
    if (call.method !== "sendPhoto") throw new Error("expected sendPhoto");
    expect(call.other.caption).toBe("Текст");
    expect(call.other.reply_markup).toEqual({ inline_keyboard: buttons });
  });

  it("text-only post goes via sendMessage with HTML text", () => {
    const call = buildChannelPost("@olenevod_shop", { textHtml: "<i>Курсив</i>" });
    expect(call.method).toBe("sendMessage");
    if (call.method !== "sendMessage") return;
    expect(call.text).toBe("<i>Курсив</i>");
    expect(call.other.parse_mode).toBe("HTML");
  });

  it("empty buttons array yields no reply_markup", () => {
    const call = buildChannelPost("@chan", { textHtml: "x", photoFileId: "f", buttons: [] });
    if (call.method !== "sendPhoto") throw new Error("expected sendPhoto");
    expect(call.other.reply_markup).toBeUndefined();
  });
});
