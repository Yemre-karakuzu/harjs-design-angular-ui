import type { ParagraphColors } from "../../../libs/infrastructure/types";
import type { IFontWeightProps, ISizeProps, IUpperCaseProps } from "../../../libs/infrastructure/types/IGlobalProps";

/** Title, Paragraph, Blockquote ve Kbd'nin ortak prop'ları. */
interface IProps extends ISizeProps, IUpperCaseProps, IFontWeightProps {
  align?: "left" | "center" | "right";
  /** Palet rengi ya da herhangi bir CSS rengi. */
  color?: ParagraphColors | (string & {});
}

export default IProps;
