import type { HarRender, KanbanBoardColumnProps } from "../../../libs/infrastructure/types";

export type Config<T extends object> = {
  locale?: Intl.LocalesArgument;
  /** Verilirse pano ekranın kalan yüksekliğini doldurur; `bottom` altta bırakılacak boşluktur. */
  safeAreaOffset?: { top?: number; right?: number; bottom?: number; left?: number };
  /** `(lazyLoad)` ile istenen kayıt sayısı. Varsayılan: 10. */
  perPage?: number;
  filter?: {
    keys: (item: T) => { key: keyof T; name: string; value: string; type: "select" | "date" }[];
  };
};

/** Etkin filtreler: arama metni `keyword`, tarih alanları `{ from, to }`, seçim alanları dizi olarak gelir. */
export type KanbanBoardQuery = Record<string, unknown>;

/** `(itemMove)` olayının verdiği nesne: kart, bırakıldığı sütun ve sütundaki yeni sırası. */
export interface IKanbanBoardMove<T, TColumnProperties = unknown> {
  item: T;
  columnKey: string;
  columnProperties: TColumnProperties;
  index: number;
}

/** `(lazyLoad)` olayının verdiği nesne. */
export interface IKanbanBoardRequest {
  /** Filtre yokken `null` gelir. */
  query: KanbanBoardQuery | null;
  perPage: number;
  currentPage: number;
}

interface IProps<T extends object, TColumnProperties> {
  trackBy: (item: T) => string;
  columns: KanbanBoardColumnProps<T, TColumnProperties>[];
  /** Kartın görünümü: `<ng-template let-item let-column="column">` ya da metin dönen fonksiyon. */
  renderItem?: HarRender<T, { index: number; column: KanbanBoardColumnProps<T, TColumnProperties> }>;
  loading?: boolean;
  config?: Config<T>;
}

export default IProps;
