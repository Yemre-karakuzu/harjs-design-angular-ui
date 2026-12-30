import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  IValidationProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";
import type { Color } from "../../../libs/infrastructure/types";
import type { TextEditorTool } from "./helpers";

export type { TextEditorTool };

export interface ITextEditorList<T extends object = object> {
  render: {
    /** Öğede gösterilecek alanın adı. */
    display: keyof T;
    items: T[];
  };
  /** Listeyi açan karakter. Varsayılan: "@". */
  triggerKey?: string;
  color?: Color;
}

interface IProps<T extends object = object>
  extends IValidationProps, IColorProps, IDisabledProps, IVariantProps<{ component: "text-editor" }>, IBorderProps {
  name?: string;
  /** HTML (`[(value)]`); boş içerikte boş metin. */
  value?: string;
  /** Yazarken açılan öneri listesi; seçilen öğe metne etiket olarak eklenir. */
  dynamicList?: ITextEditorList<T>;
  height?: number;
  placeholder?: string;
  /**
   * `true` varsayılan araçları gösterir, `false` araç çubuğunu gizler.
   * Dizi verilirse yalnızca listedeki araçlar, verilen sırayla görünür; `"divider"` ayırıcı ekler.
   * @default true
   */
  toolbar?: boolean | TextEditorTool[];
  config?: {
    /** Karakter sayacı. `max` aşılınca sayaç kırmızıya döner, yazma engellenmez. */
    counter?: boolean | { max?: number };
    locale?: string;
  };
}

export default IProps;
