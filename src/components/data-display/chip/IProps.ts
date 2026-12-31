import type {
  IBorderProps,
  IColorProps,
  IFontWeightProps,
  IIconProps,
  ISizeProps,
  IUpperCaseProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

export type ChipImagePosition = "start" | "end";

export type ChipImage = {
  src: string;
  alt?: string;
  position?: ChipImagePosition;
  fit?: "cover" | "contain";
};

interface IProps
  extends IVariantProps, IColorProps, IBorderProps, IIconProps, ISizeProps, IUpperCaseProps, IFontWeightProps {
  text: string;
  customColor?: string;
  image?: ChipImage | ChipImage[];
  /** Silme (×) düğmesini gösterir; tıklanınca `(delete)` çalışır. */
  deletable?: boolean;
  config?: {
    locale?: string;
    /** Sil düğmesinin erişilebilir adı ve sekme sırası. */
    delete?: { label?: string; tabIndex?: number };
  };
}

export default IProps;
