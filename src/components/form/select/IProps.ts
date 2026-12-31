import type { AttributeMap } from "../../../libs/core/application/hooks/HarAttributes";
import type { Color, Option, Sizes, Variants } from "../../../libs/infrastructure/types";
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

/** Çoklu seçimde seçilen değerlerin (Chip) görünümü. */
export interface ISelectStatus {
  color?: Color;
  selected?: { variant?: Variants; color?: Color; size?: Sizes };
}

export interface ISelectConfig {
  clear?: boolean;
  locale?: string;
  validation?: { text: "visible" | "hidden" };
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
  options: Option[];
  /** Tek seçimde seçenek, `multiple` ile seçenek dizisi; `[(value)]` ile bağlanır. */
  value?: Option | Option[];
  multiple?: boolean;
  /** Seçilen değerleri chip yerine alan içinde adet olarak gösterir. */
  selectionCount?: boolean;
  status?: ISelectStatus;
  /** Alanın üstünde sabit duran etiket. Verilmezse placeholder yüzen etiket olur. */
  label?: string;
  required?: boolean;
  readOnly?: boolean;
  /** Listede olmayan metin yeni seçenek olarak eklenebilir; ekleyince `(create)` çalışır. */
  creatable?: boolean;
  /** Liste burada süzülmez; `(search)` ile gelen metne göre `options` dışarıdan yenilenir. */
  serverSearch?: boolean;
  /** Alana yazılacak diğer nitelikler. */
  attributes?: AttributeMap;
  config?: ISelectConfig;
}

export default IProps;
