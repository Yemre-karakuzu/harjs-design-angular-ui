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
    IVariantProps<{ component: "checkbox" }>,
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
  /** Kısmi seçim (Figma Selection = Indeterminate). Seçiliyken etkin olmaz. */
  indeterminate?: boolean;
}

export default IProps;
