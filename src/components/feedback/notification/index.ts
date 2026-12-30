import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from "@angular/core";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/notification/styles.css";
import { HarNotificationItem } from "./Item";
import type { NotificationItemData } from "./Item";
import { createNotificationId, getStackLayer, isStacked, normalizeStatus } from "./helpers";
import type { Direction, NotificationCommand } from "../../../libs/core/application/contexts/types";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type INotificationLocale from "../../../libs/core/application/locales/notification/INotificationLocale";
import NotificationTR from "../../../libs/core/application/locales/notification/tr";
import NotificationEN from "../../../libs/core/application/locales/notification/en";

const NOTIFICATION_TIMEOUT = 3000;
const DIRECTIONS: Direction[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

/** Genellikle `HarNotificationService` ile kullanılır; `trigger` değiştikçe o anki prop'larla bir bildirim de ekler. */
@Component({
  selector: "har-notification",
  imports: [HarNotificationItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Köşeler ekrana sabitlenir; kök eleman yerleşimde yer kaplamaz
  host: { "[style.display]": "'contents'", "[attr.title]": "null" },
  template: `
    @for (corner of corners(); track corner.direction) {
      <div
        class="har-notification"
        [class]="corner.direction"
        [class.is-stacked]="corner.stacked"
        (mouseenter)="pauseTimers(corner.ids)"
        (mouseleave)="handleMouseLeave($event, corner.ids)"
        (focusin)="pauseTimers(corner.ids)"
        (focusout)="handleFocusOut($event, corner.ids)"
      >
        @for (item of corner.items; track item.id) {
          <div
            [harNotificationItem]="item"
            [layer]="corner.stacked ? getStackLayer($index, corner.items.length) : undefined"
            [edge]="corner.edge"
            [closeLabel]="t('Notification.Close')"
            (close)="removeNotification($event)"
          ></div>
        }
      </div>
    }
  `,
})
export class HarNotification {
  readonly title = input<IProps["title"]>("");
  readonly message = input<IProps["message"]>();
  readonly status = input<IProps["status"]>("information");
  readonly direction = input<IProps["direction"]>("bottom-left");
  readonly trigger = input<IProps["trigger"]>(false);
  readonly duration = input<IProps["duration"]>(NOTIFICATION_TIMEOUT);
  readonly config = input<IProps["config"]>();

  // refs
  private _timerCount = 0;
  private _previousTrigger: boolean | undefined;
  private _isFirstTrigger = true;
  private readonly _timeouts = new Map<string, ReturnType<typeof setTimeout>>();
  // Kapanma zamanı (deadline) ve hover/odakta duraklatılan kalan süreler.
  private readonly _deadlines = new Map<string, number>();
  private readonly _paused = new Map<string, number>();

  // states
  private readonly items = signal<NotificationItemData[]>([]);

  // hooks
  protected readonly t = useTranslation<INotificationLocale>(() => this.config()?.locale, {
    tr: NotificationTR,
    en: NotificationEN,
  }).t;

  // variables
  protected readonly getStackLayer = getStackLayer;
  // Sınır aşılınca bildirimler üst üste yığılır; kapandıkça sayı düşerse liste yeniden açılır.
  protected readonly corners = computed(() =>
    DIRECTIONS.map((direction) => {
      const items = this.items().filter((item) => item.direction === direction);
      return {
        direction,
        items,
        ids: items.map((item) => item.id),
        stacked: isStacked(items.length),
        edge: direction.startsWith("top") ? ("top" as const) : ("bottom" as const),
      };
    }).filter((corner) => corner.items.length > 0),
  );

  constructor() {
    // effects
    // trigger her değiştiğinde o anki prop'larla yeni bir bildirim ekle
    effect(() => {
      const trigger = this.trigger();
      const isChanged = !this._isFirstTrigger && trigger !== this._previousTrigger;
      this._isFirstTrigger = false;
      this._previousTrigger = trigger;
      if (!isChanged) return;

      untracked(() =>
        this.dispatch({
          op: "push",
          id: createNotificationId(),
          title: this.title(),
          message: this.message(),
          status: this.status(),
          duration: this.duration(),
        }),
      );
    });

    inject(DestroyRef).onDestroy(() => {
      this._timeouts.forEach((timeoutId) => clearTimeout(timeoutId));
      this._timeouts.clear();
    });
  }

  // methods
  /** Bildirim ekler, günceller ya da kapatır. */
  dispatch(command: NotificationCommand) {
    if (command.op === "dismiss") {
      this.removeNotification(command.id);
      return;
    }

    const existing = this.items().find((item) => item.id === command.id);
    const nextItem: NotificationItemData = {
      id: command.id,
      title: command.title ?? existing?.title ?? "",
      message: "message" in command ? command.message : existing?.message,
      status: command.status !== undefined ? normalizeStatus(command.status) : (existing?.status ?? "information"),
      direction: existing?.direction ?? this.direction() ?? "bottom-left",
      pending: "pending" in command ? Boolean(command.pending) : (existing?.pending ?? false),
      duration: command.duration ?? NOTIFICATION_TIMEOUT,
      timerKey: (this._timerCount += 1),
    };

    this.items.update((items) =>
      existing ? items.map((item) => (item.id === command.id ? nextItem : item)) : [...items, nextItem],
    );
    this.scheduleTimeout(command.id, nextItem.duration);
  }

  protected removeNotification(id: string) {
    this.clearTimer(id);
    this.items.update((items) => items.filter((item) => item.id !== id));
  }

  // Kullanıcı bir köşedeki bildirimleri okurken (hover ya da klavye odağı) süreleri durur.
  protected pauseTimers(ids: string[]) {
    ids.forEach((id) => {
      const timeoutId = this._timeouts.get(id);
      const deadline = this._deadlines.get(id);
      if (timeoutId === undefined || deadline === undefined) return;
      clearTimeout(timeoutId);
      this._timeouts.delete(id);
      this._paused.set(id, Math.max(0, deadline - Date.now()));
    });
  }

  protected handleMouseLeave(event: MouseEvent, ids: string[]) {
    if (!(event.currentTarget as HTMLElement).contains(document.activeElement)) this.resumeTimers(ids);
  }

  protected handleFocusOut(event: FocusEvent, ids: string[]) {
    const next = event.relatedTarget as Node | null;
    if (!next || !(event.currentTarget as HTMLElement).contains(next)) this.resumeTimers(ids);
  }

  private resumeTimers(ids: string[]) {
    ids.forEach((id) => {
      const remaining = this._paused.get(id);
      if (remaining !== undefined) this.scheduleTimeout(id, Math.max(remaining, 1));
    });
  }

  private clearTimer(id: string) {
    clearTimeout(this._timeouts.get(id));
    this._timeouts.delete(id);
    this._deadlines.delete(id);
    this._paused.delete(id);
  }

  private scheduleTimeout(id: string, duration: number) {
    this.clearTimer(id);
    if (duration === 0 || !Number.isFinite(duration)) return;

    this._timeouts.set(
      id,
      setTimeout(() => this.removeNotification(id), duration),
    );
    this._deadlines.set(id, Date.now() + duration);
  }
}
