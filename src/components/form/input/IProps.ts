import type { AttributeMap } from "../../../libs/core/application/hooks/HarAttributes";
import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  IPlaceholderProps,
  ISizeProps,
  IUpperCaseProps,
  IValidationProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

export type InputIconPosition = "start" | "end";

export interface IInputConfig {
  /** type="password" iken sağdaki göster/gizle düğmesi. Varsayılan: true. */
  passwordToggle?: boolean;
  locale?: string;
}

interface IProps
  extends
    IVariantProps<{ component: "input" }>,
    IColorProps,
    IBorderProps,
    ISizeProps,
    IUpperCaseProps,
    IPlaceholderProps,
    IDisabledProps,
    IValidationProps {
  /** Alandaki metin; `[(value)]` ile bağlanır. Verilmezse alan kendi değerini tutar. */
  value?: string | number;
  /** Kendi değerini tutan alanın başlangıç metni. */
  defaultValue?: string | number;
  /** Alanın üstünde sabit duran etiket (Standard Input). Verilmezse placeholder yüzen etiket olur. */
  label?: string;
  type?: string;
  /** Input'un genişliği; sayı verilirse piksel sayılır. */
  width?: string | number;
  required?: boolean;
  readOnly?: boolean;
  /** Input'a yazılacak diğer nitelikler (`autocomplete`, `pattern`, `aria-*` ...). */
  attributes?: AttributeMap;
  config?: IInputConfig;
}

export default IProps;
