import type { FilterOperator } from "../../../libs/infrastructure/shared/Enums";
import type { Errors, HarContent, HarRender, MimeTypes, TableColumnProps } from "../../../libs/infrastructure/types";
import type { DateRangeValue } from "../../form/date-picker/IProps";

export type Operator =
  | "Contains"
  | "DoesNotContains"
  | "Equals"
  | "DoesNotEquals"
  | "BeginsWith"
  | "EndsWith"
  | "Blank"
  | "NotBlank"
  | "Between";

/** Sayısal kolon filtresi: boş bırakılan uç sınır uygulanmaz. */
export type NumberRangeValue = { min?: number; max?: number };

export type FilterValue = {
  value: string | number | boolean | DateRangeValue | NumberRangeValue;
  operator: FilterOperator;
};

export type ActionAppearance = "icon" | "labeled";

export type Actions = {
  /** `"icon"` yalnız ikon ve ipucu gösterir; `"labeled"` düğmede metni de gösterir (varsayılan). */
  appearance?: ActionAppearance;
  import?: ImportActionType;
  export?: ExportActionType;
  create?: CreateActionType;
  delete?: DeleteActionType;
};
export type Sort<T> = { key: keyof T; direction: "asc" | "desc" | null };
export type SearchedParam = { [key: string]: FilterValue | FilterValue[] };

export type Config<T extends object> = {
  locale?: Intl.LocalesArgument;
  /** Arama, sıralama ve sayfalama sunucuda yapılır; tablo yalnız olayları bildirir. */
  isServerSide?: boolean;
  /** Başlıkları sıralama düğmesine çevirir. */
  isProperties?: boolean;
  /** Başlıktaki arama ikonuyla açılan sütun arama satırını ve sütun filtrelerini etkinleştirir. */
  isSearchable?: boolean;
  /** Araç çubuğunda tüm görünen sütunlarda arayan genel arama alanı. Sunucu modunda yalnız onChange çağrılır. */
  globalSearch?: boolean | { placeholder?: string; onChange?: (text: string) => void };
  /** Satırları dönüşümlü zeminle gösterir. */
  isStriped?: boolean;
  scroll?: {
    maxHeight: string | number;
  };
  subrow?: {
    openAutomatically?: boolean;
    /** Alt satırların bulunduğu alan. Varsayılan: `subitems`. */
    selector?: string;
    button?: boolean;
    /** Alt satırlar yerine tek hücrede çizilen içerik; `[subrow]` verilirse o kullanılır. */
    render?: {
      styles?: Record<string, string | number>;
      element?: (parentItem: T, subItems: unknown) => HarContent;
    };
  };
  dnd?: {
    /** Sürüklerken imlecin yanında görünen kutu. */
    renderItem?: HarContent;
  };
  isTreeView?: boolean;
  validation?: {
    /** `alan_satırAnahtarı` biçiminde hata metinleri (`useValidation`). */
    errors: Errors<T>;
    /** Denetlenecek satırlar: seçim açıksa seçilenler, değilse tümü. Her satıra `trackByValue` eklenir. */
    getChangeData?: (items: T[]) => void;
  };
  columnManagement?: {
    enabled?: boolean;
    storageKey?: string;
    /** `false` ise sütun yöneticisinde PDF seçimi gösterilmez. Varsayılan: `true`. */
    pdfExport?: boolean;
  };
};

/** Alt parçaların kullandığı ayarlar; dil metne çevrilmiştir. */
export type TableSettings<T extends object> = Omit<Config<T>, "locale"> & { locale?: string };

type ImportActionType = {
  title?: string;
  message?: string;
  text?: string;
  buttonText?: string;
  allowedTypes?: MimeTypes[];
  prefixItem?: HarContent;
  suffixItem?: HarContent;
  onClick: (formData: FormData | undefined, files: File[], base64: string[]) => void;
};

type ExportActionType = {
  title?: string;
  message?: string;
  text?: string;
  content?: HarContent;
  /** Onaylanınca seçili PDF sütunlarının anahtarlarıyla çalışır. */
  onClick: (payload?: { pdfColumns: string[] }) => void;
};

type CreateActionType = {
  text?: string;
  onClick: (event: MouseEvent) => void;
};

type DeleteActionType = {
  title?: string;
  message?: string;
  text?: string;
  onClick: () => void;
};

/** `(sortedParams)` olayının verdiği nesne. */
export interface ITableSort<T> {
  params: Sort<T>[];
  query: string;
}

/** `(searchedParams)` olayının verdiği nesne. */
export interface ITableSearch {
  params: SearchedParam | null;
  query: string;
  operator?: FilterOperator;
}

/** `(rowEdit)` olayının verdiği nesne: satırın yeni hali, anahtarı ve değişen alan. */
export interface ITableRowEdit<T> {
  item: T;
  trackByValue: string;
  key: keyof T | null;
}

/** `(rowClick)` olayının verdiği nesne. */
export interface ITableRowClick<T> {
  item: T;
  event: MouseEvent | KeyboardEvent;
}

/** Sütun anahtarına göre hücre görünümleri: `<ng-template let-item let-value="value" let-index="index">`. */
export type TableCells<T> = Partial<Record<string, HarRender<T, { value: unknown; index: number }>>>;

interface IProps<T extends object> {
  trackBy?: (item: T) => string;
  title?: string;
  description?: string;
  extra?: HarContent;
  data: T[];
  columns: TableColumnProps<T>[];
  cells?: TableCells<T>;
  subrow?: HarRender<T, { items: unknown }>;
  actions?: Actions;
  rowBackgroundColor?: (item: T) => string;
  selections?: T[];
  selectionDisabled?: (item: T) => boolean;
  pagination?: {
    totalRecords: number;
    perPage: number;
    currentPage?: number;
    onChange?: (currentPage: number, perPage: number) => void;
  };
  config?: Config<T>;
}

export default IProps;
