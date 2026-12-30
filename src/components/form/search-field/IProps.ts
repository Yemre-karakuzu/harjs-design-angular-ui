import type { HarIconContent } from "../../../libs/infrastructure/types";

export type SearchFieldSize = "sm" | "md" | "lg";

interface IProps {
  /** Sm 44 / Md 52 / Lg 60px. */
  size?: SearchFieldSize;
  value?: string;
  /**
   * Alan boşken gösterilecek klavye kısayolu tuşları (ör. `["⌘", "K"]`).
   * Yalnız gerçekten çalışan bir kısayol varsa verilmelidir.
   */
  shortcut?: string[];
  /** Büyüteç yerine gösterilecek ikon. */
  icon?: HarIconContent;
  disabled?: boolean;
  config?: {
    locale?: string;
  };
}

export default IProps;
