import type { AttributeMap } from "../../../../libs/core/application/hooks/HarAttributes";
import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  IIconProps,
  IPlaceholderProps,
  ISizeProps,
  IUpperCaseProps,
  IValidationProps,
  IVariantProps,
} from "../../../../libs/infrastructure/types/IGlobalProps";

/** Tek bir etiketin (Chip) görünümü. */
export interface ITagAppearance extends IVariantProps, IColorProps, IBorderProps, ISizeProps, IIconProps {}

export interface ITagsConfig {
  /** Yazılınca etiketi ekleyen, yapıştırınca metni bölen ayırıcı. Varsayılan: ",". */
  delimiter?: string | RegExp;
  /** Ayırıcı ya da satır sonu içeren yapıştırmayı etiketlere böler. Varsayılan: true. */
  paste?: boolean;
  /** Alandan çıkınca yazılı metni etikete çevirir ("add") ya da siler ("clear"). Verilmezse metin kalır. */
  blur?: "add" | "clear";
  /** Aynı etiketin birden çok kez eklenmesine izin verir. Varsayılan: false. */
  duplicates?: boolean;
  /** `max` aşılabilir; aşıldığında alan hatalı görünür. Varsayılan: false. */
  overflow?: boolean;
  /** Çift tıklama ya da Enter ile yerinde düzenleme. Varsayılan: false. */
  editable?: boolean;
  /** Tümünü temizle düğmesi. Varsayılan: true. */
  clear?: boolean;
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
  /** Alanın üstünde sabit duran etiket. Verilmezse placeholder yüzen etiket olur. */
  label?: string;
  /** Etiketler; `[(value)]` ile bağlanır. Verilmezse bileşen kendi listesini tutar. */
  value?: string[];
  /** Kendi listesini tutan bileşenin başlangıç etiketleri. */
  defaultValue?: string[];
  /** Yazılmakta olan metin; `[(inputValue)]` ile bağlanır. */
  inputValue?: string;
  defaultInputValue?: string;
  readOnly?: boolean;
  required?: boolean;
  /** Etiket başına en fazla karakter. */
  maxLength?: number;
  /** En fazla etiket sayısı. */
  max?: number;
  /** Eklemeden (ve düzenlemeyi kaydetmeden) önce metni dönüştürür. Varsayılan: baştaki ve sondaki boşlukları siler. */
  sanitize?: (value: string) => string;
  /** `false` dönerse etiket eklenmez. `tags`, diğer etiketlerdir. */
  validate?: (value: string, tags: string[]) => boolean;
  /** Etiketlerin görünümü; fonksiyon verilirse etiket başına belirlenir. */
  tag?: ITagAppearance | ((value: string, index: number) => ITagAppearance | undefined);
  /** Metin alanına yazılacak diğer nitelikler. */
  attributes?: AttributeMap;
  config?: ITagsConfig;
}

export default IProps;
