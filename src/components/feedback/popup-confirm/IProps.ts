import type { PopupButtonConfig, Status } from "../../../libs/core/application/contexts/types";

interface IProps {
  title: string;
  message?: string;
  status: (Status | "save" | "delete") | number;
  isOpen: boolean;
  buttons?: PopupButtonConfig | null;
  config?: {
    locale?: string;
  };
}

export default IProps;
