import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";
import type { HarContent, HarIconContent, HarRender, Sizes } from "../../../libs/infrastructure/types";
import type ButtonProps from "../../form/button/IProps";
import type { TreeViewKey } from "./helpers";

export type { TreeViewKey };

export type TreeViewSize = Extract<Sizes, "xs" | "sm" | "md" | "lg">;

export interface ITreeViewRenderInfo<T> {
  /** Kardeşleri arasındaki sırası. */
  index: number;
  /** Kök öğe 0, her `subitems` seviyesi 1 artar. */
  level: number;
  group: boolean;
  expanded: boolean;
  /** Alt öğeleri `loadItems` ile yükleniyor. */
  loading: boolean;
  disabled: boolean;
  /** Seçili ya da (`config.checkbox` ile) işaretli; grupta bütün alt öğeler işaretliyse `true`. */
  selected: boolean;
  indeterminate: boolean;
  /** Altındaki en uç öğelerden seçili olanların sayısı. */
  selectedCount: number;
  /** Altındaki en uç öğelerin sayısı. */
  totalCount: number;
  /** Kökten öğeye kadar üst gruplar. */
  parents: T[];
}

/** Verilmeyen metinler `config.locale` dilinden gelir. */
export interface ITreeViewTexts {
  search?: string;
  expandAll?: string;
  collapseAll?: string;
  /** Ağaçta hiç öğe yokken gösterilir. */
  empty?: HarContent;
  /** Aramayla eşleşen öğe yokken gösterilir. */
  noResults?: HarContent;
  /** Açılan grubun alt öğesi yokken gösterilir. */
  groupEmpty?: HarContent;
  loadError?: string;
  retry?: string;
}

export interface ITreeViewConfig {
  /** Ağacın üstündeki başlık; erişilebilir adı da buradan alınır. */
  title?: HarContent;
  search?: boolean;
  /** Tümünü aç/kapat düğmesi; nesne verilirse düğmenin görünümü değişir. */
  expandAll?: boolean | Pick<ButtonProps, "variant" | "color" | "border" | "size">;
  /** `row`: satıra tıklamak grubu açar. `icon`: grup yalnız ok ikonundan açılır. */
  expandOn?: "row" | "icon";
  /** Alt öğelerin girintisi. Girinti yoksa kılavuz çizgisi de çizilmez. */
  indent?: boolean;
  /** Satırlara checkbox ekler (`multiple` ile); grup işaretlenince alt öğeleri de işaretlenir. */
  checkbox?: boolean;
  /** Açık grubun altındaki dikey kılavuz çizgisi. */
  guide?: boolean;
  animation?: boolean;
  /** `collapse` verilmezse açık grupta `expand` ikonu 90 derece döner. */
  icons?: Partial<Record<"expand" | "collapse" | "search", HarIconContent>>;
  texts?: ITreeViewTexts;
  locale?: Intl.LocalesArgument;
}

/** `(selectionChange)` olayının verdiği nesne. */
export interface ITreeViewSelection<T> {
  value: TreeViewKey[];
  /** Seçili anahtarların veride bulunan öğeleri. */
  items: T[];
}

interface IProps<T extends object>
  extends IVariantProps<{ component: "tree-view" }>, IColorProps, IBorderProps, IDisabledProps {
  /** İç içe öğeler `subitems` alanında verilir. */
  data: T[];
  itemKey: (item: T) => TreeViewKey;
  /** Öğenin görünümü: `<ng-template let-item let-level="level">` ya da metin dönen fonksiyon. */
  renderItem?: HarRender<T, ITreeViewRenderInfo<T>>;
  size?: TreeViewSize;
  /**
   * Tekli seçimde anahtar (seçim yoksa `null`), `multiple` ile anahtar dizisi.
   * `config.checkbox` ile yalnız en uç öğelerin anahtarlarını taşır.
   */
  value?: TreeViewKey | TreeViewKey[] | null;
  multiple?: boolean;
  /** Açık grupların anahtarları (`[(expanded)]`); verilmezse bileşen kendi tutar. */
  expanded?: TreeViewKey[];
  /** `expanded` verilmediğinde başlangıçta açık gruplar; `true` hepsini açar. */
  defaultExpanded?: boolean | TreeViewKey[];
  /** Alt öğeleri sonradan yüklenecek gruplar. `loadItems` ile birlikte kullanılır. */
  itemLazy?: (item: T) => boolean;
  /** Grup ilk açıldığında çağrılır; sonucu bileşen saklar. */
  loadItems?: (item: T) => Promise<T[]>;
  /** Seçilemeyen öğeler. Devre dışı grubun alt öğeleri de devre dışıdır. */
  itemDisabled?: (item: T) => boolean;
  /** Aramada kullanılacak metin. Verilmezse öğenin düz metin ve sayı alanları aranır. */
  searchText?: (item: T) => string;
  config?: ITreeViewConfig;
}

export default IProps;
