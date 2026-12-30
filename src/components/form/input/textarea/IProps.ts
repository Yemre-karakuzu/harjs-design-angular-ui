import type { AttributeMap } from "../../../../libs/core/application/hooks/HarAttributes";
import type {
  IDisabledProps,
  IPlaceholderProps,
  IValidationProps,
} from "../../../../libs/infrastructure/types/IGlobalProps";

interface IProps extends IValidationProps, IPlaceholderProps, IDisabledProps {
  /** Metin; `[(value)]` ile bağlanır. Verilmezse alan kendi değerini tutar. */
  value?: string;
  /** Kendi değerini tutan alanın başlangıç metni. */
  defaultValue?: string;
  /** Alanın üstünde sabit duran etiket. */
  label?: string;
  rows?: number | string;
  readOnly?: boolean;
  required?: boolean;
  /** Textarea'ya yazılacak diğer nitelikler. */
  attributes?: AttributeMap;
}

export default IProps;
