import type { HarContent, TabProps } from "../../../libs/infrastructure/types";

export type TabsVariant = "underline" | "pill" | "segmented" | "folder" | "minimal";
export type TabsOrientation = "horizontal" | "vertical";

/** Sekme içeriği `ng-template` ise bu değerleri alır: `let-tab`, `let-index="index"`. */
export interface ITabContext {
  $implicit: TabProps;
  index: number;
}

interface IProps {
  /** Seçili sekme, `activeTab` verilmediğinde `sessionStorage` içinde sayfa yolu ve bu adla saklanır. */
  name: string;
  tabs: TabProps[];
  /** Controlled (`[(activeTab)]`) seçili sekmenin sırası (0'dan başlar). */
  activeTab?: number;
  /** Uncontrolled başlangıç sekmesi; saklanan bir değer varsa o kullanılır. */
  defaultActiveTab?: number;
  variant?: TabsVariant;
  orientation?: TabsOrientation;
  /** `content` verilmeyen sekmelerin içeriği; bileşenin içine de yazılabilir. */
  content?: HarContent;
  config?: {
    locale?: string;
  };
}

export default IProps;
