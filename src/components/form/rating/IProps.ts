import type { Color, HarIconContent, Sizes } from "../../../libs/infrastructure/types";
import type { IDisabledProps, IValidationProps } from "../../../libs/infrastructure/types/IGlobalProps";
import type { RatingHighlight } from "./helpers";

export type { RatingHighlight };

export type RatingSize = Extract<Sizes, "xs" | "sm" | "md" | "lg">;

/** İkon adı, emoji ya da `<ng-template>`. */
export type RatingIcon = HarIconContent | (string & {});

/** Verilmeyen metinler `config.locale` dilinden gelir. */
export interface IRatingTexts {
  /** Bir değerin ekran okuyucuya okunan adı. */
  value?: (value: number, count: number) => string;
}

export interface IRatingConfig {
  /** Öğe sayısı, yani verilebilecek en yüksek puan. */
  count?: number;
  /** Yarım puan verilebilir. */
  half?: boolean;
  /** Seçili değere yeniden tıklamak puanı 0'a döndürür. */
  clear?: boolean;
  /** Yıldızın yerine geçen ikon ya da emoji. Fonksiyon her öğe için ayrı ikon döndürür; `item` 1'den başlar. */
  icon?: RatingIcon | ((item: number) => RatingIcon);
  /** `fill` değere kadar bütün öğeleri, `single` yalnız seçili öğeyi doldurur. */
  highlight?: RatingHighlight;
  texts?: IRatingTexts;
  locale?: string;
}

interface IProps extends IDisabledProps, IValidationProps {
  /** 0 puan verilmediğini gösterir. */
  value?: number;
  label?: string;
  /** Öğelerin altındaki açıklama metni. */
  description?: string;
  color?: Color;
  size?: RatingSize;
  /** Puanı yalnız gösterir. 4.3 gibi ara değerler orantılı doldurulur. */
  readOnly?: boolean;
  /** Form gönderiminde kullanılan alan adı. */
  name?: string;
  required?: boolean;
  config?: IRatingConfig;
}

export default IProps;
