import type { HarContent, HarIconContent } from "../../../libs/infrastructure/types";

export type SegmentedControlSize = "sm" | "md";

export type SegmentedControlOption = {
  value: string;
  /** Görünen metin. Yalnız ikonlu seçeneklerde `aria-label` zorunludur. */
  label?: HarContent;
  icon?: HarIconContent;
  disabled?: boolean;
  "aria-label"?: string;
};

interface IProps {
  options: SegmentedControlOption[];
  /** Seçili değer; verilmezse ilk etkin seçenek. */
  value?: string;
  /** Sm 36 / Md 44px. */
  size?: SegmentedControlSize;
  /** Radio grubunun adı; form gönderiminde kullanılır. */
  name?: string;
  disabled?: boolean;
}

export default IProps;
