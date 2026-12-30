import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/popover/styles.css";
import { calculatePopoverPosition } from "./position";
import { HarParagraph, HarTitle } from "../../data-display/typography";
import { HarButton } from "../../form/button";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import useFollow from "../../../libs/core/application/hooks/useFollow";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useTriggerAttributes from "../../../libs/core/application/hooks/useTriggerAttributes";
import type IPopoverLocale from "../../../libs/core/application/locales/popover/IPopoverLocale";
import PopoverEN from "../../../libs/core/application/locales/popover/en";
import PopoverTR from "../../../libs/core/application/locales/popover/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import UID from "../../../libs/infrastructure/shared/UID";

const EXIT_MS = 180;

// İç içe açılan panellerde Escape yalnızca en üsttekini kapatır
const popoverStack: HarPopover[] = [];

/**
 * İçine yazılan eleman tetikleyicidir.
 *
 * @example
 * ```html
 * <har-popover title="Paylaş" [content]="form"><button harButton>Paylaş</button></har-popover>
 * ```
 */
@Component({
  selector: "har-popover",
  imports: [HarButton, HarParagraph, HarPortal, HarTitle, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-popover-wrapper", "[class.full-width]": "fullWidth()", "[attr.title]": "null" },
  template: `
    <div
      *harPortal="presence.visible()"
      #panel
      class="har-popover"
      [class.is-confirm]="confirmable()"
      [class.is-entered]="presence.entered()"
      role="dialog"
      aria-modal="true"
      [id]="uid + '-panel'"
      [attr.aria-labelledby]="title() ? uid + '-title' : null"
      [attr.aria-describedby]="message() ? uid + '-message' : null"
      tabindex="-1"
    >
      @if (title()) {
        <div class="title">
          <h4 harTitle [id]="uid + '-title'" size="sm">{{ title() }}</h4>
        </div>
      }
      @if (message()) {
        <p harParagraph [id]="uid + '-message'" class="message" size="sm">{{ message() }}</p>
      }
      @if (!CONTENT.IsEmpty(content())) {
        <div class="content"><ng-container [ngTemplateOutlet]="CONTENT.Template(content())" />{{ CONTENT.Text(content()) }}</div>
      }
      @if (confirmable()) {
        <div class="footer">
          <button harButton variant="outlined" color="gray" size="sm" (click)="handleConfirm(false)">{{
            config()?.buttons?.cancel ?? t("Popover.Cancel")
          }}</button>
          <button harButton color="green" size="sm" (click)="handleConfirm(true)">{{
            config()?.buttons?.okay ?? t("Popover.Okay")
          }}</button>
        </div>
      }
    </div>

    <div #trigger (mousedown)="$event.stopPropagation()" (click)="handleTriggerClick($event)"><ng-content /></div>
  `,
})
export class HarPopover {
  readonly title = input<IProps["title"]>();
  readonly message = input<IProps["message"]>();
  readonly content = input<IProps["content"]>();
  /** Panelin altında iptal ve onay düğmelerini gösterir; seçim `(confirm)` ile dinlenir. */
  readonly confirmable = input(false, { transform: booleanAttribute });
  readonly windowBlur = input(false, { transform: booleanAttribute });
  readonly fullWidth = input(false, { transform: booleanAttribute });
  readonly config = input<IProps["config"]>();
  /** Onayda `true`, iptalde `false` ile çalışır; panel kendiliğinden kapanır. */
  readonly confirm = output<boolean>();

  // refs
  private readonly _wrapper = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _panel = viewChild<ElementRef<HTMLElement>>("panel");
  private readonly _trigger = viewChild.required<ElementRef<HTMLElement>>("trigger");

  // states
  private readonly open = signal(false);

  // hooks
  protected readonly uid = UID.Next("har-popover");
  protected readonly t = useTranslation<IPopoverLocale>(() => this.config()?.locale, {
    tr: PopoverTR,
    en: PopoverEN,
  }).t;
  protected readonly presence = usePresence(this.open, {
    exitMs: EXIT_MS,
    onEntered: () => this._panel()?.nativeElement.focus({ preventScroll: true }),
  });

  // variables
  protected readonly CONTENT = CONTENT;

  constructor() {
    // effects
    useTriggerAttributes(
      () => this._trigger().nativeElement,
      () => ({
        "aria-expanded": String(this.open()),
        "aria-haspopup": "dialog",
        "aria-controls": this.presence.visible() ? `${this.uid}-panel` : null,
      }),
    );

    useFollow(this.presence.active, {
      targets: () => [this._panel()?.nativeElement],
      update: () => this.updatePosition(),
    });

    // Paneller arasındaki sırayı tut; kapanınca, odak başka bir yere geçmediyse tetikleyiciye geri ver
    effect((onCleanup) => {
      if (!this.presence.active()) return;

      const previousFocus = document.activeElement as HTMLElement | null;
      popoverStack.push(this);

      onCleanup(() => {
        popoverStack.splice(popoverStack.lastIndexOf(this), 1);

        const focused = document.activeElement;
        if (focused !== document.body && !this._panel()?.nativeElement.contains(focused)) return;
        previousFocus?.focus({ preventScroll: true });
      });
    });

    // Dinleyiciler bir sonraki görevde eklenir ki paneli açan olay onu hemen kapatmasın
    effect((onCleanup) => {
      if (!this.presence.active()) return;

      const windowBlur = this.windowBlur();
      const timeout = window.setTimeout(() => {
        document.addEventListener("mousedown", this.handleClickOutside);
        document.addEventListener("keydown", this.handleKeys);
        if (!windowBlur) window.addEventListener("blur", this.close);
      }, 0);

      onCleanup(() => {
        window.clearTimeout(timeout);
        document.removeEventListener("mousedown", this.handleClickOutside);
        document.removeEventListener("keydown", this.handleKeys);
        window.removeEventListener("blur", this.close);
      });
    });
  }

  // methods
  readonly close = () => {
    this.open.set(false);
  };

  protected handleConfirm(value: boolean) {
    this.confirm.emit(value);
    this.close();
  }

  protected handleTriggerClick(event: MouseEvent) {
    event.stopPropagation();
    this.open.update((open) => !open);
  }

  private updatePosition() {
    const panel = this._panel()?.nativeElement;
    if (!panel) return;

    const next = calculatePopoverPosition(
      this._trigger().nativeElement.getBoundingClientRect(),
      panel.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
    );

    panel.style.top = `${next.top}px`;
    panel.style.left = `${next.left}px`;
  }

  private readonly handleClickOutside = (event: Event) => {
    const target = event.target as Node | null;
    if (!target || this._panel()?.nativeElement.contains(target) || this._wrapper.contains(target)) return;
    this.close();
  };

  private readonly handleKeys = (event: KeyboardEvent) => {
    if (event.key === "Tab") {
      OVERLAY.TrapTab(event, this._panel()?.nativeElement ?? null);
      return;
    }

    if (event.key !== "Escape" || popoverStack[popoverStack.length - 1] !== this) return;
    event.preventDefault();
    event.stopPropagation();
    this.close();
  };
}
