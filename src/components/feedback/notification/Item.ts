import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import type { StackLayer } from "./helpers";
import { HarSpinner } from "../spinner";
import { HarButton } from "../../form/button";
import { HarIcon } from "../../icons";
import type { Direction, Status } from "../../../libs/core/application/contexts/types";
import type { Icons } from "../../../libs/infrastructure/types";

// Figma Notification: durum ikonları Phosphor ailesinden, renkleri CSS'te semantic ikon rolleriyle verilir
const STATUS_ICON: Record<Status, Icons> = {
  information: "Info",
  success: "CheckCircle",
  warning: "ExclamationCircle",
  error: "XCircle",
};

export type NotificationItemData = {
  id: string;
  title: string;
  message?: string;
  status: Status;
  direction: Direction;
  pending?: boolean;
  duration: number;
  // Süre her yeniden planlandığında değişir; zaman çizgisi animasyonu bu anahtarla baştan başlar.
  timerKey: number;
};

/** Tek bir bildirim satırını render eder; konum ve yığın düzeni köşe kapsayıcısına aittir. */
@Component({
  selector: "div[harNotificationItem]",
  imports: [HarButton, HarIcon, HarSpinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_itemClassName()",
    // Yığında her katman kenardan bir adım (--space-10) ilerler; üst köşede aşağı, alt köşede yukarı.
    // Adım sayısı CSS'e sayı olarak verilir; hover veya odakta yığın açılınca CSS bu kaydırmayı kaldırır.
    "[style.--_notification-step]": "step()",
    "[style.z-index]": "layer() ? layer()!.step + 1 : null",
    "[attr.role]": "isAlert() ? 'alert' : 'status'",
    "[attr.aria-live]": "isAlert() ? 'assertive' : 'polite'",
    "aria-atomic": "true",
  },
  template: `
    <span class="status-icon" aria-hidden="true">
      @if (item().pending) {
        <har-spinner size="sm" status="information" label="" />
      } @else {
        <!-- DS: halka sabit kalır, içindeki işaret çizilerek gelir; iki katman aynı ikonu farklı maskeyle gösterir. -->
        <span class="ring"><svg [harIcon]="STATUS_ICON[item().status]" [size]="24"></svg></span>
        <span class="glyph"><svg [harIcon]="STATUS_ICON[item().status]" [size]="24"></svg></span>
      }
    </span>

    <div class="content">
      <span class="title">{{ item().title }}</span>
      @if (item().message) {
        <span class="message">{{ item().message }}</span>
      }
    </div>

    <ng-template #x><svg harIcon="X" [size]="20"></svg></ng-template>
    <button
      harButton
      variant="borderless"
      color="gray"
      size="sm"
      shape="square"
      class="close"
      [attr.aria-label]="closeLabel()"
      [icon]="{ element: x }"
      (click)="close.emit(item().id)"
    ></button>

    @if (hasTimeline()) {
      <span class="timeline" aria-hidden="true">
        @for (key of [item().timerKey]; track key) {
          <span class="fill" [style.--_notification-duration]="item().duration + 'ms'"></span>
        }
      </span>
    }
  `,
})
export class HarNotificationItem {
  readonly item = input.required<NotificationItemData>({ alias: "harNotificationItem" });
  readonly layer = input<StackLayer>();
  readonly edge = input<"top" | "bottom">("top");
  readonly closeLabel = input.required<string>();
  readonly close = output<string>();

  // variables
  protected readonly STATUS_ICON = STATUS_ICON;
  protected readonly isAlert = computed(() => this.item().status === "error" || this.item().status === "warning");
  protected readonly hasTimeline = computed(() => {
    const { pending, duration } = this.item();
    return !pending && duration > 0 && Number.isFinite(duration);
  });
  protected readonly step = computed(() => {
    const layer = this.layer();
    if (!layer) return null;
    return this.edge() === "top" ? layer.step : -layer.step;
  });
  protected readonly _itemClassName = computed(() => {
    const layer = this.layer();
    const _className = ["har-notification-item", this.item().pending ? "loading" : this.item().status];
    if (layer) _className.push(layer.front ? "is-front" : "is-behind");
    return _className.join(" ");
  });
}
