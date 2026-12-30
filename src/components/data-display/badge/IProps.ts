import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  IIconProps,
  ISizeProps,
  IStatusProps,
  IUpperCaseProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

export type BadgeConfig = {
  /** `count` bu değeri geçince `{n}+` yazılır. Varsayılan `99`. */
  overflowCount?: number;
  /** İşareti sağ üst köşeden kaydırır, piksel olarak: `[x, y]`. */
  offset?: [number, number];
  /** `count` 0 iken de işareti gösterir. */
  showZero?: boolean;
};

interface IProps
  extends
    IVariantProps,
    IStatusProps,
    IColorProps,
    ISizeProps,
    IIconProps,
    IBorderProps,
    IDisabledProps,
    IUpperCaseProps {
  /** Durum etiketi. */
  text?: string;
  /** Sayı ya da kısa metin. İçerik verilirse onun köşesine yerleşir. */
  count?: number | string;
  /** Sayı yerine durum noktası gösterir. */
  dot?: boolean;
  config?: BadgeConfig;
}

export interface IRibbonProps extends IStatusProps, IColorProps, IDisabledProps {
  text: string;
  /** Kurdelenin köşesi. Varsayılan `end`. */
  placement?: "start" | "end";
}

export default IProps;
