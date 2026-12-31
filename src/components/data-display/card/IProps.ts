import type { CardColors, HarContent } from "../../../libs/infrastructure/types";
import type { IBorderProps, IStatusProps, IVariantProps } from "../../../libs/infrastructure/types/IGlobalProps";

export type CardImagePosition = "top" | "overlay" | "start" | "end";

export type CardImage = {
  src: string;
  alt?: string;
  height?: string | number;
  width?: string | number;
  position?: CardImagePosition;
  fit?: "cover" | "contain";
};

interface IProps extends IVariantProps<{ component: "card" }>, IStatusProps<{ component: "card" }>, IBorderProps {
  title?: string;
  color?: CardColors;
  /** Başlığın yanındaki eylemler. */
  actions?: HarContent;
  image?: CardImage;
}

export default IProps;
