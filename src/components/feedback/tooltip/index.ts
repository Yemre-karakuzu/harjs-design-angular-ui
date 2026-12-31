import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  input,
  linkedSignal,
  signal,
  viewChild,
} from "@angular/core";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/tooltip/styles.css";
import { calculateTooltipPosition } from "./position";
import type { TooltipDirection } from "./position";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import { optionalBoolean } from "../../../libs/infrastructure/shared/INPUT";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import UID from "../../../libs/infrastructure/shared/UID";

@Component({
  selector: "har-tooltip",
  imports: [HarPortal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-tooltip-wrapper" },
  template: `
    <div
      #trigger
      (mouseenter)="setHovered(true)"
      (mouseleave)="setHovered(false)"
      (focusin)="handleFocusIn($event)"
      (focusout)="handleFocusOut($event)"
      (click)="dismiss()"
      (keydown)="handleKeyDown($event)"
    >
      <ng-content />
    </div>

    <div
      *harPortal="isOpen()"
      #tooltip
      role="tooltip"
      class="har-tooltip"
      [class]="resolvedDirection()"
      [class.is-ready]="ready()"
      [id]="uid"
    >
      @for (line of lines(); track $index) {
        <span class="text">
          @if (isList()) {
            <span class="bullet" aria-hidden="true">&#8226;</span>
            <span>{{ line }}</span>
          } @else {
            {{ line }}
          }
        </span>
      }
    </div>
  `,
})
export class HarTooltip {
  readonly text = input.required<IProps["text"]>();
  readonly direction = input<TooltipDirection>("top");
  readonly open = input(undefined, { transform: optionalBoolean });

  // refs
  private readonly _trigger = viewChild.required<ElementRef<HTMLElement>>("trigger");
  private readonly _tooltip = viewChild<ElementRef<HTMLElement>>("tooltip");
  private _positionFrame = 0;

  // states
  // Hover ve focus ayrı tutulur; ikisinden biri varken açık kalır.
  private readonly hovered = signal(false);
  private readonly focused = signal(false);
  protected readonly ready = signal(false);
  protected readonly resolvedDirection = linkedSignal<TooltipDirection>(() => this.direction());

  // hooks
  protected readonly uid = UID.Next("har-tooltip");

  // variables
  private readonly internalOpen = computed(() => this.hovered() || this.focused());
  protected readonly isOpen = computed(() => this.open() ?? this.internalOpen());
  protected readonly isList = computed(() => Array.isArray(this.text()));
  protected readonly lines = computed(() => {
    const text = this.text();
    return Array.isArray(text) ? text : [text];
  });

  constructor() {
    // effects
    // Açıkken tetikleyiciyi ipucuyla ilişkilendir; kapanınca kullanıcının kendi değeri kalır
    afterRenderEffect((onCleanup) => {
      if (!this._tooltip()) return;

      const target = this.getDescribedElement();
      if (!target) return;
      const own = target.getAttribute("aria-describedby");
      target.setAttribute("aria-describedby", [own, this.uid].filter(Boolean).join(" "));

      onCleanup(() => {
        const rest = (target.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((id) => id && id !== this.uid);
        if (rest.length > 0) target.setAttribute("aria-describedby", rest.join(" "));
        else target.removeAttribute("aria-describedby");
      });
    });

    // İpucu DOM'a girince konumu ölç; giriş geçişi için iki frame sonra görünür yap
    afterRenderEffect((onCleanup) => {
      const tooltip = this._tooltip();
      this.direction();
      if (!tooltip) {
        this.ready.set(false);
        return;
      }

      this.updatePosition();
      if (OVERLAY.PrefersReducedMotion()) this.ready.set(true);
      else onCleanup(OVERLAY.AfterPaint(() => this.ready.set(true)));
    });

    // Açıkken sayfa kayar, boyutlanır ya da içerik değişirse konumu tazele
    effect((onCleanup) => {
      const tooltip = this._tooltip()?.nativeElement;
      if (!tooltip) return;

      const resizeObserver = new ResizeObserver(this.schedulePosition);
      const mutationObserver = new MutationObserver((records) => {
        if (records.every((record) => tooltip.contains(record.target))) return;
        this.schedulePosition();
      });

      window.addEventListener("resize", this.schedulePosition);
      window.addEventListener("scroll", this.schedulePosition, { capture: true, passive: true });
      resizeObserver.observe(tooltip);
      mutationObserver.observe(document.body, { attributes: true, childList: true, subtree: true });

      onCleanup(() => {
        window.removeEventListener("resize", this.schedulePosition);
        window.removeEventListener("scroll", this.schedulePosition, true);
        resizeObserver.disconnect();
        mutationObserver.disconnect();
        window.cancelAnimationFrame(this._positionFrame);
        this._positionFrame = 0;
      });
    });
  }

  // methods
  protected setHovered(hovered: boolean) {
    this.hovered.set(hovered);
  }

  protected handleFocusIn(event: FocusEvent) {
    // Fare ve dokunmayla gelen odak, işaretçi ayrılınca ipucunu açık tutmasın; yalnız klavye odağı sayılır
    if ((event.target as HTMLElement).matches(":focus-visible")) this.focused.set(true);
  }

  protected handleFocusOut(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (next && this._trigger().nativeElement.contains(next)) return;
    this.focused.set(false);
  }

  protected dismiss() {
    this.hovered.set(false);
    this.focused.set(false);
  }

  protected handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape" || !this.internalOpen() || this.open() !== undefined) return;
    event.stopPropagation();
    this.dismiss();
  }

  /** Özel elemanlarda (`har-switch` gibi) odak içerideki alana gider; açıklama da ona yazılır. */
  private getDescribedElement(): Element | null {
    const { children } = this._trigger().nativeElement;
    if (children.length !== 1) return null;
    const [child] = Array.from(children) as HTMLElement[];
    return child.localName.startsWith("har-") ? (OVERLAY.GetFocusable(child)[0] ?? child) : child;
  }

  private updatePosition() {
    const tooltip = this._tooltip()?.nativeElement;
    if (!tooltip) return;

    const next = calculateTooltipPosition({
      triggerRect: this._trigger().nativeElement.getBoundingClientRect(),
      tooltipRect: tooltip.getBoundingClientRect(),
      direction: this.direction(),
      viewport: { width: window.innerWidth, height: window.innerHeight },
    });

    tooltip.style.top = `${next.top}px`;
    tooltip.style.left = `${next.left}px`;
    this.resolvedDirection.set(next.direction);
  }

  private readonly schedulePosition = () => {
    if (this._positionFrame) return;
    this._positionFrame = window.requestAnimationFrame(() => {
      this._positionFrame = 0;
      this.updatePosition();
    });
  };
}
