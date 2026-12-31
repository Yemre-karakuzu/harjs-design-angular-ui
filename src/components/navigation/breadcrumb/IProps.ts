import type { HarContent } from "../../../libs/infrastructure/types";

export type BreadcrumbItem = {
  /** Kalıcı kimlik. Aynı metni taşıyan iki öğe olabileceği için etiket anahtar olarak kullanılmaz. */
  key?: string | number;
  /** Görünen metin. Kısa tutulur; ikon ya da Chip için `ng-template` verilir. */
  label: HarContent;
  /** Verilirse `<a>` olur. Son öğede (açık sayfa) ve disabled öğelerde kullanılmaz. */
  href?: string;
  /**
   * Öğeye tıklanınca çağrılır; `href` yoksa öğe düğme olur. Angular Router ile `router.navigate` burada çağrılır.
   * Son öğede ve disabled öğelerde kullanılmaz.
   */
  onClick?: (event: MouseEvent) => void;
  /** Yolda görünür ama tıklanamaz. */
  disabled?: boolean;
  /** Öğenin yanındaki menüde açılan ilgili sayfalar. Tek seviyedir; içteki `menu` yok sayılır. */
  menu?: BreadcrumbItem[];
};

interface IProps {
  /** Sayfa yolu; son öğe açık olan sayfadır. */
  items: BreadcrumbItem[];
  /** Öğelerin arasındaki süs. */
  separator?: HarContent;
  /**
   * Uzun yolun ortasını gizler: ilk öğe, menü ve son `maxItems - 1` öğe görünür. 2'den küçükse yok sayılır.
   */
  maxItems?: number;
  config?: {
    locale?: string;
  };
}

export default IProps;
