import type IButtonProps from "../../../../components/form/button/IProps";
import type { HarContent } from "../../../infrastructure/types";

export type Status = "success" | "warning" | "information" | "error";
export type Direction = "top-left" | "top-right" | "bottom-left" | "bottom-right";

export type NotificationCommand = {
  op: "push" | "update" | "dismiss";
  id: string;
  title?: string;
  message?: string;
  status?: Status | number;
  duration?: number;
  pending?: boolean;
};

/** Düğme içeriği `children`, tıklama işlevi `onClick` ile verilir; ayar nesnesi şablon taşıyamaz. */
export type PopupButtonProps = IButtonProps & { children?: HarContent; onClick?: (event: MouseEvent) => void };

export type PopupButtonConfig = {
  okay?: PopupButtonProps;
  cancel?: PopupButtonProps;
};

export type ConfirmAskPayload = {
  title: string;
  message?: string;
  status: (Status | "save" | "delete") | number;
  buttons?: PopupButtonConfig | null;
};
