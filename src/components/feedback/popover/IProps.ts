import type { HarContent } from "../../../libs/infrastructure/types";

interface IProps {
  title?: string;
  message?: string;
  /** Panelin içeriği. */
  content?: HarContent;
  /**
   * Pencere odağı kaybedince panel açık kalır. Panelde dosya seçici varsa kullanılır; verilmezse panel kapanır.
   */
  windowBlur?: boolean;
  fullWidth?: boolean;
  config?: {
    locale?: string;
    buttons?: {
      okay?: string;
      cancel?: string;
    };
  };
}

export default IProps;
