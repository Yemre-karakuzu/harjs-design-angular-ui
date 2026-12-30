import type { Color, HarRender } from "../../../libs/infrastructure/types";

export interface IDnDConfig {
  /** Tutamacı gösterir. Varsayılan: true. */
  handle?: boolean;
  /** Sürükleme yalnız tutamaçtan başlar. Varsayılan: true (`handle` açıkken). */
  handleOnly?: boolean;
  /** Yer tutucu, tutamaç ve bırakma vurgusunun rengi. Varsayılan: `blue`. */
  color?: Color;
}

interface IProps<T> {
  /** Sıralama değişince güncellenir (`[(data)]`). */
  data: T[];
  /** Öğenin görünümü: `<ng-template let-item let-index="index">` ya da metin dönen fonksiyon. */
  renderItem?: HarRender<T, { index: number }>;
  /** Kararlı anahtar; verilmezse öğenin sırası kullanılır. */
  itemKey?: (item: T, index: number) => string | number;
  /** Listeler arası taşımada (Kanban) sütun kimliği. Aynı listede sıralama için gerekmez. */
  columnKey?: string;
  disabled?: boolean;
  config?: IDnDConfig;
}

export default IProps;
