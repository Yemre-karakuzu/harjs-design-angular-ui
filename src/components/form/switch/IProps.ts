import type { HarIconContent } from "../../../libs/infrastructure/types";
import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  ISizeProps,
  IUpperCaseProps,
  IValidationProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

interface IProps
  extends
    IVariantProps<{ component: "switch" }>,
    IColorProps,
    IBorderProps,
    ISizeProps,
    IUpperCaseProps,
    IValidationProps,
    IDisabledProps {
  checked?: boolean;
  label?: string;
  /** Etiketin altında, etiketle hizalı açıklama metni. */
  description?: string;
  icon?: {
    checked?: HarIconContent;
    unchecked?: HarIconContent;
  };
}

export default IProps;
