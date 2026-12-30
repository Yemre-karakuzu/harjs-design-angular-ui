import { Injectable, InjectionToken, inject } from "@angular/core";
import type { ComponentRef, Provider } from "@angular/core";
import { HarOverlayHost } from "./Overlay";
import type { ConfirmAskPayload, Direction, NotificationCommand, PopupButtonConfig, Status } from "./types";
import { HarNotification } from "../../../../components/feedback/notification";
import { createNotificationId, resolveToastContent } from "../../../../components/feedback/notification/helpers";
import type { PromiseToastOptions, ToastFields } from "../../../../components/feedback/notification/helpers";
import { HarPopupConfirm } from "../../../../components/feedback/popup-confirm";

export type NotificationOptions = {
  direction?: Direction;
  /** Kapanma süresi (ms). Varsayılan 3000. */
  duration?: number;
  /** Bildirim ve onay penceresindeki düğme metinlerinin dili. Varsayılan "tr". */
  locale?: string;
};

export const HAR_NOTIFICATION_OPTIONS = new InjectionToken<NotificationOptions>("har-notification-options", {
  factory: () => ({}),
});

/** React'teki `<NotificationProvider direction duration locale>` ayarları. */
export const provideHarNotification = (options: NotificationOptions): Provider => ({
  provide: HAR_NOTIFICATION_OPTIONS,
  useValue: options,
});

export type ToastStatusOptions = {
  message?: string;
  duration?: number;
};

export type ToastShowOptions = ToastStatusOptions & {
  title: string;
  status?: Status | number;
};

export type ConfirmAskOptions = ConfirmAskPayload & {
  confirmText?: string;
  cancelText?: string;
};

const toLoadingFields = (loading: string | ToastFields): ToastFields =>
  typeof loading === "string"
    ? { title: loading, status: "information", duration: 0 }
    : { status: "information", duration: 0, ...loading };

/**
 * React'teki `useNotification` karşılığı.
 *
 * @example
 * ```ts
 * private readonly notification = inject(HarNotificationService);
 * this.notification.success("Kaydedildi");
 * ```
 */
@Injectable({ providedIn: "root" })
export class HarNotificationService {
  // refs
  private _notification: ComponentRef<HarNotification> | null = null;

  // hooks
  private readonly _overlay = inject(HarOverlayHost);
  private readonly _options = inject(HAR_NOTIFICATION_OPTIONS);

  // methods
  show({ title, message, status = "information", duration }: ToastShowOptions): string {
    const id = createNotificationId();
    this.dispatch({
      op: "push",
      id,
      title,
      message,
      status,
      duration: duration ?? this.getDefaultDuration(),
      pending: false,
    });
    return id;
  }

  success(title: string, options?: ToastStatusOptions) {
    return this.show({ title, ...options, status: "success" });
  }

  error(title: string, options?: ToastStatusOptions) {
    return this.show({ title, ...options, status: "error" });
  }

  warning(title: string, options?: ToastStatusOptions) {
    return this.show({ title, ...options, status: "warning" });
  }

  information(title: string, options?: ToastStatusOptions) {
    return this.show({ title, ...options, status: "information" });
  }

  promise<T>(source: Promise<T> | (() => Promise<T>), options: PromiseToastOptions<T>): Promise<T> {
    const pending = typeof source === "function" ? source() : source;
    const loading = toLoadingFields(options.loading);
    const id = createNotificationId();

    const settle = (next: ToastFields, status: Status) =>
      this.dispatch({
        op: "update",
        id,
        title: next.title,
        message: next.message,
        status: next.status ?? status,
        duration: next.duration ?? this.getDefaultDuration(),
        pending: false,
      });

    this.dispatch({ op: "push", id, ...loading, pending: true });

    return pending
      .then((data) => {
        settle(resolveToastContent(options.success, data, "success"), "success");
        return data;
      })
      .catch((reason: unknown) => {
        settle(resolveToastContent(options.error, reason, "error"), "error");
        throw reason;
      });
  }

  private getDefaultDuration() {
    return this._options.duration ?? 3000;
  }

  private dispatch(command: NotificationCommand) {
    if (!this._notification) {
      this._notification = this._overlay.mount(HarNotification);
      this._notification?.setInput("direction", this._options.direction ?? "bottom-left");
      this._notification?.setInput("config", { locale: this._options.locale });
    }
    this._notification?.instance.dispatch(command);
  }
}

/**
 * React'teki `useConfirm` karşılığı.
 *
 * @example
 * ```ts
 * const confirmed = await inject(HarConfirmService).ask({ title: "Silinsin mi?", status: "delete" });
 * ```
 */
@Injectable({ providedIn: "root" })
export class HarConfirmService {
  // refs
  private _popup: ComponentRef<HarPopupConfirm> | null = null;
  private _resolver: ((value: boolean) => void) | null = null;

  // hooks
  private readonly _overlay = inject(HarOverlayHost);
  private readonly _options = inject(HAR_NOTIFICATION_OPTIONS);

  // methods
  ask({ confirmText, cancelText, buttons, title, message, status }: ConfirmAskOptions): Promise<boolean> {
    const nextButtons: PopupButtonConfig = {
      okay: { ...buttons?.okay, ...(confirmText ? { children: confirmText } : {}) },
      cancel: { ...buttons?.cancel, ...(cancelText ? { children: cancelText } : {}) },
    };

    // Üst üste ask gelirse önceki promise'i false ile kapat.
    this._resolver?.(false);
    this._resolver = null;

    const popup = this.getPopup();
    if (!popup) return Promise.resolve(false);

    popup.setInput("title", title);
    popup.setInput("message", message);
    popup.setInput("status", status);
    popup.setInput("buttons", nextButtons);
    popup.setInput("isOpen", true);

    return new Promise<boolean>((resolve) => {
      this._resolver = resolve;
    });
  }

  close() {
    this.settle(false);
  }

  private getPopup() {
    if (this._popup) return this._popup;

    this._popup = this._overlay.mount(HarPopupConfirm);
    this._popup?.setInput("config", { locale: this._options.locale });
    this._popup?.instance.confirm.subscribe((confirmed) => this.settle(confirmed));
    return this._popup;
  }

  private settle(value: boolean) {
    this._resolver?.(value);
    this._resolver = null;
    this._popup?.setInput("isOpen", false);
  }
}
