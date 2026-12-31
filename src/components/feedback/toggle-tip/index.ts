import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/toggle-tip/styles.css";
import { getArrowOffset, getSettings } from "./helpers";
import { calculateTooltipPosition } from "../tooltip/position";
import type { TooltipDirection } from "../tooltip/position";
import { HarButton } from "../../form/button";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import useFollow from "../../../libs/core/application/hooks/useFollow";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useTriggerAttributes from "../../../libs/core/application/hooks/useTriggerAttributes";
import type IToggleTipLocale from "../../../libs/core/application/locales/toggle-tip/IToggleTipLocale";
import ToggleTipEN from "../../../libs/core/application/locales/toggle-tip/en";
import ToggleTipTR from "../../../libs/core/application/locales/toggle-tip/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import { optionalBoolean } from "../../../libs/infrastructure/shared/INPUT";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

const EXIT_MS = 180;

/** Escape'i kendi yöneten katmanlar. */
const OVERLAYS =
  ".har-toggle-tip.is-entered, .har-popover.is-entered, .har-select-options, .har-date-calendar, .har-modal-wrapper.opened, .har-drawer-wrapper.opened";

// Katmanlar body'nin sonuna eklendiği için DOM'da panelden sonra gelen, panelin üstünde açılmıştır
const getOverlaysAbove = (panel: HTMLElement) =>
  [...document.querySelectorAll(OVERLAYS)].filter(
    (node) => panel.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING,
  );

/** İçine yazılan eleman tetikleyicidir; boşsa hazır bilgi butonu gösterilir. */
@Component({
  selector: "har-toggle-tip",
  imports: [HarButton, HarPortal, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "har-toggle-tip-wrapper",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
    // Satır ya da kart gibi tıklanabilir bir kapsayıcı, tetikleyici tıklamasıyla tetiklenmesin
    "(click)": "$event.stopPropagation()",
  },
  template: `
    <span #trigger class="trigger" (click)="handleTriggerClick($event)" (keydown)="handleTriggerKeyDown($event)"
      ><ng-content
        ><button
          harButton
          variant="borderless"
          color="gray"
          shape="circle"
          [size]="size()"
          [icon]="{ element: config()?.icon ?? 'Info' }"
          [attr.aria-label]="config()?.texts?.trigger ?? t('ToggleTip.Trigger')"
        ></button></ng-content
    ></span>

    <!-- mousedown durdurulur ki tetikleyicinin içinde bulunduğu Popover bunu dışarı tıklama sayıp kapanmasın -->
    <div
      *harPortal="presence.visible()"
      #panel
      role="dialog"
      [id]="uid + '-panel'"
      [class]="_panelClassName()"
      [style]="panelStyle()"
      [attr.aria-label]="ariaLabelledBy() ? null : (ariaLabel() ?? config()?.texts?.panel ?? t('ToggleTip.Panel'))"
      [attr.aria-labelledby]="ariaLabelledBy()"
      [attr.aria-describedby]="ariaDescribedBy() ?? (CONTENT.Text(content()) ? uid + '-content' : null)"
      tabindex="-1"
      (mousedown)="$event.stopPropagation()"
      (keydown)="handlePanelKeyDown($event)"
    >
      <div [id]="uid + '-content'" class="content"><ng-container [ngTemplateOutlet]="CONTENT.Template(content())" />{{ CONTENT.Text(content()) }}</div>
    </div>
  `,
})
export class HarToggleTip {
  readonly content = input<IProps["content"]>();
  readonly size = input<IProps["size"]>("md");
  readonly open = input(undefined, { transform: optionalBoolean });
  readonly defaultOpen = input(false, { transform: booleanAttribute });
  readonly config = input<IProps["config"]>();
  /** Panel `document.body` içinde durduğu için sınıf ve stil ayrı verilir. */
  readonly panelClass = input<string>();
  readonly panelStyle = input<Record<string, string | number> | null>(null);
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });
  readonly openChange = output<boolean>();

  // refs
  private readonly _wrapper = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _trigger = viewChild.required<ElementRef<HTMLElement>>("trigger");
  private readonly _panel = viewChild<ElementRef<HTMLElement>>("panel");

  // states
  private readonly uncontrolled = linkedSignal(() => this.defaultOpen());

  // variables
  private readonly settings = computed(() => getSettings(this.config()));
  private readonly isOpen = computed(() => this.open() ?? this.uncontrolled());
  private readonly resolvedDirection = linkedSignal<TooltipDirection>(() => this.settings().direction);

  // hooks
  protected readonly uid = UID.Next("har-toggle-tip");
  protected readonly t = useTranslation<IToggleTipLocale>(() => this.config()?.locale, {
    tr: ToggleTipTR,
    en: ToggleTipEN,
  }).t;
  protected readonly presence = usePresence(this.isOpen, {
    exitMs: EXIT_MS,
    onEntered: () => {
      if (!this.settings().autoFocus) return;
      const panel = this._panel()?.nativeElement ?? null;
      (OVERLAY.GetFocusable(panel)[0] ?? panel)?.focus({ preventScroll: true });
    },
  });

  // variables -> ClassName
  protected readonly CONTENT = CONTENT;
  protected readonly _panelClassName = computed(() =>
    [
      "har-toggle-tip",
      this.resolvedDirection(),
      ...Utils.GetClassName(undefined, undefined, undefined, undefined, this.size()),
      this.settings().arrow ? "has-arrow" : undefined,
      this.presence.entered() ? "is-entered" : undefined,
      this.panelClass(),
    ]
      .filter(Boolean)
      .join(" "),
  );

  constructor() {
    // effects
    useTriggerAttributes(
      () => this._trigger().nativeElement,
      () => ({
        "aria-expanded": String(this.isOpen()),
        "aria-haspopup": "dialog",
        "aria-controls": this.presence.visible() ? `${this.uid}-panel` : null,
      }),
    );

    // Panel ölçülüp yerleştirildikten sonra görünür olur; açıkken içerik ya da sayfa değiştikçe konumu güncelle
    useFollow(this.presence.active, {
      targets: () => {
        this.settings();
        return [this._panel()?.nativeElement, this._trigger().nativeElement];
      },
      update: () => this.updatePosition(),
    });

    // Kapanınca, kullanıcı başka bir öğeye geçmediyse focus'u tetikleyiciye geri ver
    effect((onCleanup) => {
      if (!this.presence.active()) return;

      onCleanup(() => {
        const focused = document.activeElement;
        if (!this.settings().restoreFocus) return;
        if (focused !== document.body && !this._panel()?.nativeElement.contains(focused)) return;
        this.focusTrigger();
      });
    });

    // Escape capture aşamasında yakalanır ki arkadaki Modal ya da Drawer da kapanmasın
    effect((onCleanup) => {
      if (!this.presence.active() || !this.settings().closeOnEscape) return;

      window.addEventListener("keydown", this.handleEscape, true);
      onCleanup(() => window.removeEventListener("keydown", this.handleEscape, true));
    });

    effect((onCleanup) => {
      if (!this.presence.active() || !this.settings().closeOnOutside) return;

      window.addEventListener("pointerdown", this.handleOutside);
      window.addEventListener("focusin", this.handleOutside);
      onCleanup(() => {
        window.removeEventListener("pointerdown", this.handleOutside);
        window.removeEventListener("focusin", this.handleOutside);
      });
    });
  }

  // methods
  private changeOpen(next: boolean) {
    if (this.open() === undefined) this.uncontrolled.set(next);
    this.openChange.emit(next);
  }

  private focusTrigger() {
    OVERLAY.GetFocusable(this._trigger().nativeElement)[0]?.focus({ preventScroll: true });
  }

  private updatePosition() {
    const panel = this._panel()?.nativeElement;
    if (!panel) return;

    const { direction, gap } = this.settings();
    const triggerRect = this._trigger().nativeElement.getBoundingClientRect();
    const { width, height } = panel.getBoundingClientRect();
    const next = calculateTooltipPosition({
      triggerRect,
      tooltipRect: { width, height },
      direction,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      offset: gap,
    });
    const arrowOffset = getArrowOffset({
      triggerRect,
      panelRect: { top: next.top, left: next.left, width, height },
      direction: next.direction,
    });

    panel.style.top = `${next.top}px`;
    panel.style.left = `${next.left}px`;
    panel.style.setProperty("--_toggle-tip-arrow", `${arrowOffset}px`);
    this.resolvedDirection.set(next.direction);
  }

  protected handleTriggerClick(event: MouseEvent) {
    // Disabled butona tıklama, tarayıcıya göre sarmalayıcıya ulaşabilir
    if (event.defaultPrevented || this._trigger().nativeElement.firstElementChild?.matches(":disabled")) return;
    this.changeOpen(!this.isOpen());
  }

  protected handleTriggerKeyDown(event: KeyboardEvent) {
    if (!this.isOpen() || event.key !== "Tab" || event.shiftKey) return;

    // Panel body'nin sonunda durur; Tab sırasında tetikleyiciden hemen sonra gelmesi sağlanır
    const first = OVERLAY.GetFocusable(this._panel()?.nativeElement ?? null)[0];
    if (!first) return;
    event.preventDefault();
    first.focus();
  }

  protected handlePanelKeyDown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.key !== "Tab") return;

    const panel = this._panel()?.nativeElement ?? null;
    const nodes = OVERLAY.GetFocusable(panel);
    const focused = document.activeElement;

    if (event.shiftKey) {
      if (focused !== panel && focused !== nodes[0]) return;
      event.preventDefault();
      this.focusTrigger();
      return;
    }

    // Focus tetikleyiciye alınır, tarayıcı oradan sayfadaki bir sonraki öğeye geçer
    if (nodes.length === 0 || focused === nodes[nodes.length - 1]) this.focusTrigger();
  }

  private readonly handleEscape = (event: KeyboardEvent) => {
    const panel = this._panel()?.nativeElement;
    if (event.key !== "Escape" || !panel || getOverlaysAbove(panel).length > 0) return;
    event.preventDefault();
    event.stopPropagation();
    this.changeOpen(false);
  };

  // Panelin içinden açılan katmanlar DOM'da panelin dışında durur; panelin üstünde oldukları için içerisi sayılır
  private readonly handleOutside = (event: Event) => {
    const target = event.target as Node | null;
    const panel = this._panel()?.nativeElement;
    if (!target || !panel) return;
    if ([this._wrapper, panel, ...getOverlaysAbove(panel)].some((node) => node.contains(target))) return;
    this.changeOpen(false);
  };
}
