/**
 * Builds the Bot API call for publishing a channel post.
 *
 * Pure function (no I/O) so the exact grammY/fetch parameters are unit-testable:
 * regressions like dropping the photo caption (`caption` missing from
 * sendPhoto params — the post went out as a bare photo) are caught here.
 */
import type { BotButton } from "./handlers.js";

export interface ChannelPostInput {
  textHtml: string;
  photoFileId?: string;
  buttons?: BotButton[][];
}

export type ChannelPostCall =
  | {
      method: "sendPhoto";
      chatId: string;
      photo: string;
      other: {
        caption: string;
        parse_mode: "HTML";
        reply_markup?: { inline_keyboard: BotButton[][] };
      };
    }
  | {
      method: "sendMessage";
      chatId: string;
      text: string;
      other: {
        parse_mode: "HTML";
        reply_markup?: { inline_keyboard: BotButton[][] };
      };
    };

export function buildChannelPost(chatId: string, post: ChannelPostInput): ChannelPostCall {
  const replyMarkup = post.buttons && post.buttons.length > 0 ? { inline_keyboard: post.buttons } : undefined;
  if (post.photoFileId) {
    return {
      method: "sendPhoto",
      chatId,
      photo: post.photoFileId,
      other: {
        caption: post.textHtml,
        parse_mode: "HTML",
        ...(replyMarkup ? { reply_markup: replyMarkup } : {})
      }
    };
  }
  return {
    method: "sendMessage",
    chatId,
    text: post.textHtml,
    other: {
      parse_mode: "HTML",
      ...(replyMarkup ? { reply_markup: replyMarkup } : {})
    }
  };
}
