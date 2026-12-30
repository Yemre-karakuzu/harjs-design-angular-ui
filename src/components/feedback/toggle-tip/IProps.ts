import type { HarContent, HarIconContent, Sizes } from "../../../libs/infrastructure/types";
import type { TooltipDirection } from "../tooltip/position";

export type ToggleTipSize = Extract<Sizes, "xs" | "sm" | "md" | "lg">;

export type ToggleTipDirection = TooltipDirection;

/** Verilmeyen metinler `config.locale` dilinden gelir. */
export interface IToggleTipTexts {
  /** Hazır bilgi butonunun ekran okuyucuya okunan adı. */
  trigger?: string;
  /** Açılan panelin ekran okuyucuya okunan adı. */
  panel?: string;
}

export interface IToggleTipConfig {
  /** Tercih edilen yön. Sığmazsa karşı tarafa, o da olmazsa en geniş tarafa açılır. */
  direction?: ToggleTipDirection;
  /** Panelden tetikleyiciyi gösteren ok. */
  arrow?: boolean;
  /** Tetikleyici ile panel arasındaki boşluk (px). */
  gap?: number;
  close?: {
    /** Escape ile kapanır. */
    escape?: boolean;
    /** Dışarı tıklanınca ya da focus dışarı çıkınca kapanır. */
    outside?: boolean;
  };
  focus?: {
    /** Açılınca focus panele geçer. */
    auto?: boolean;
    /** Kapanınca focus tetikleyiciye döner. */
    restore?: boolean;
  };
  /** İçine tetikleyici yazılmadığında gösterilen bilgi butonunun ikonu. */
  icon?: HarIconContent;
  texts?: IToggleTipTexts;
  locale?: string;
}

interface IProps {
  /** Panelde gösterilen içerik. */
  content: HarContent;
  size?: ToggleTipSize;
  /** Controlled (`[(open)]`) açılıp kapanma. */
  open?: boolean;
  /** Uncontrolled başlangıç durumu. */
  defaultOpen?: boolean;
  config?: IToggleTipConfig;
}

export default IProps;
