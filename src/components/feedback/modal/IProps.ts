import type { HarContent, Sizes } from "../../../libs/infrastructure/types";
import type { IBorderProps } from "../../../libs/infrastructure/types/IGlobalProps";
import type IPopoverProps from "../popover/IProps";

export type ModalSize = Sizes | "full";

export interface IClosePopover extends IPopoverProps {
  /** Verilirse panelde iptal ve onay düğmeleri çıkar; modalı kapatmak buradan yapılır. */
  onConfirm?: (confirm: boolean) => void;
}

interface IProps extends IBorderProps {
  open: boolean;
  /** Verilirse kapat düğmesi modalı kapatmaz; bu ayarlarla bir Popover açar. */
  closePopover?: IClosePopover;
  title?: string;
  description?: string;
  footer?: HarContent;
  size?: ModalSize;
  disableCloseOnBackdrop?: boolean;
  disableCloseOnEsc?: boolean;
  config?: {
    locale?: string;
    freeContent?: boolean;
    keepMounted?: boolean;
  };
}

export default IProps;
