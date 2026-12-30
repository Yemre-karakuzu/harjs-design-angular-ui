import type { HarContent } from "../../../libs/infrastructure/types";

export type EmptyStateIllustration = "inbox" | "search";

interface IProps {
  /** Hazır illüstrasyonlar (`inbox` boş, `search` sonuç yok) ya da özel bir `<ng-template>`. `null` gizler. */
  illustration?: EmptyStateIllustration | HarContent;
  /** Body/md Strong başlık. */
  title?: HarContent;
  /** Body/lg Text/secondary açıklama. */
  description?: HarContent;
  /** Altta gösterilecek aksiyon, genellikle `size="sm"` düğme. */
  action?: HarContent;
}

export default IProps;
