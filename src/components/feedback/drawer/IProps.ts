import type {
  BorderRadiuses,
  DrawerPlacement,
  DrawerSizes,
  Errors,
  HarContent,
  TabProps,
  ValidationProps,
} from "../../../libs/infrastructure/types";
import type TabsProps from "../../data-display/tabs/IProps";

type DrawerTabsConfig = Omit<TabsProps, "name" | "tabs" | "activeTab" | "content">;

/** Çekmecenin içeriği `ng-template` ise bu değerleri alır: `let-tab`, `let-index="index"`, `let-errors="errors"`. */
export interface IDrawerContext {
  /** `tabs` verilmediyse `undefined`. */
  $implicit: TabProps | undefined;
  index: number;
  errors: Errors<Record<string, string>>;
}

interface IProps {
  title?: string;
  /** Verilirse açık sekme `sessionStorage` içinde bu adla saklanır. */
  name?: string;
  size?: DrawerSizes;
  placement?: DrawerPlacement;
  tabs?: TabProps[];
  /** Controlled (`[(activeTab)]`) seçili sekmenin sırası (0'dan başlar). */
  activeTab?: number;
  /** `tabs` varsa `content` verilmeyen sekmelerin, yoksa çekmecenin içeriği; bileşenin içine de yazılabilir. */
  content?: HarContent;
  border?: { radius: Exclude<BorderRadiuses, "full"> };
  open: boolean;
  /**
   * Verilirse Drawer kapanmadan önce kurallar denetlenir; hata varsa açık kalır. Kuralın `step` değeri
   * 1'den başlayan sekme sırasıdır. Hatalar içerik şablonuna `errors` olarak geçer.
   */
  validation?: {
    data: object;
    /** `never`: kural dizisi, kendi form tipiyle yazılmış olsa da kabul edilir. */
    rules: ValidationProps<never>[];
  };
  disableCloseOnBackdrop?: boolean;
  disableCloseOnEsc?: boolean;
  config?: {
    locale?: string;
    freeContent?: boolean;
    tabs?: DrawerTabsConfig;
  };
}

export default IProps;
