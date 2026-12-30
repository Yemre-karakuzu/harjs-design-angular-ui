import type { IColorProps } from "../../../libs/infrastructure/types/IGlobalProps";

export type DividerOrientation = "horizontal" | "vertical";
export type DividerVariant = "fade" | "solid" | "dashed";
export type DividerAlign = "start" | "center" | "end";

interface IProps extends IColorProps {
  /** Çizginin yönü. Dikey çizgi flex satırını doldurur. */
  orientation?: DividerOrientation;
  /** Çizginin görünümü; `fade` iki ucu yumuşatır. */
  variant?: DividerVariant;
  /** İçerik verildiğinde etiketin yeri. */
  align?: DividerAlign;
  config?: {
    /** CSS `margin`; yöne göre gelen varsayılanın yerine geçer. */
    margin?: string | number;
  };
}

export default IProps;
