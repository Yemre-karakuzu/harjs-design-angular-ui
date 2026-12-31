import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/modal/styles.css";
import { HarParagraph, HarTitle } from "../../data-display/typography";
import { HarButton } from "../../form/button";
import { HarIcon } from "../../icons";
import { HarPopover } from "../popover";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IModalLocale from "../../../libs/core/application/locales/modal/IModalLocale";
import ModalEN from "../../../libs/core/application/locales/modal/en";
import ModalTR from "../../../libs/core/application/locales/modal/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

const BASE_Z = 1050;
const EXIT_MS = 260;

/** Modalın üstünde açılan katmanlar; açıkken Escape ve Tab onlara aittir. */
const INNER_OVERLAYS = ".har-popover, .har-select-options, .har-date-calendar";

const modalStack: HarModal[] = [];

const getInnerOverlay = () => document.querySelector<HTMLElement>(INNER_OVERLAYS);

@Component({
  selector: "har-modal",
  imports: [HarButton, HarIcon, HarParagraph, HarPopover, HarPortal, HarTitle, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // İçerik body'ye taşınır; kök eleman yerleşimde yer kaplamaz
  host: {
    "[style.display]": "'contents'",
    "[attr.title]": "null",
    "[attr.role]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    <ng-template #x><svg harIcon="X" [size]="20"></svg></ng-template>

    <div
      *harPortal="presence.visible() || !!config()?.keepMounted"
      class="har-modal-wrapper"
      [class]="presence.visible() ? 'opened' : 'closed'"
      [class.is-entered]="presence.entered()"
      [attr.aria-hidden]="!open()"
      [style.z-index]="zIndex()"
    >
      <div class="har-modal-bg" (mousedown)="handleBackdrop()"></div>

      <div
        #modal
        [class]="_modalClassName()"
        [style]="panelStyle()"
        [attr.role]="role()"
        [attr.aria-modal]="open() || null"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledBy() ?? (title() ? titleId : description() ? descriptionId : null)"
        [attr.aria-describedby]="ariaDescribedBy() ?? (title() && description() ? descriptionId : null)"
        tabindex="-1"
        (transitionend)="handleTransitionEnd($event)"
      >
        <div class="header" [class.bare]="!title() && !description()">
          @if (title() || description()) {
            <div class="heading">
              @if (title()) {
                <h4 harTitle [id]="titleId" size="md">{{ title() }}</h4>
              }
              @if (description()) {
                <p harParagraph [id]="descriptionId" size="sm">{{ description() }}</p>
              }
            </div>
          }
          @if (closePopover(); as popover) {
            <div>
              <har-popover
                [title]="popover.title"
                [message]="popover.message"
                [content]="popover.content"
                [confirmable]="!!popover.onConfirm"
                [windowBlur]="!!popover.windowBlur"
                [fullWidth]="!!popover.fullWidth"
                [config]="popover.config"
                (confirm)="popover.onConfirm?.($event)"
              >
                <button
                  harButton
                  class="close"
                  variant="borderless"
                  color="gray"
                  size="sm"
                  shape="square"
                  [icon]="{ element: x }"
                  [attr.aria-label]="t('Modal.Close')"
                ></button>
              </har-popover>
            </div>
          } @else {
            <button
              harButton
              class="close"
              variant="borderless"
              color="gray"
              size="sm"
              shape="square"
              [icon]="{ element: x }"
              [attr.aria-label]="t('Modal.Close')"
              (click)="requestClose()"
            ></button>
          }
        </div>

        <div class="content" [class.free]="config()?.freeContent"><ng-content /></div>

        @if (!CONTENT.IsEmpty(footer())) {
          <div class="footer"><ng-container [ngTemplateOutlet]="CONTENT.Template(footer())" />{{ CONTENT.Text(footer()) }}</div>
        }
      </div>
    </div>
  `,
})
export class HarModal {
  readonly open = model(false);
  readonly closePopover = input<IProps["closePopover"]>();
  readonly title = input<IProps["title"]>();
  readonly description = input<IProps["description"]>();
  readonly footer = input<IProps["footer"]>();
  readonly size = input<IProps["size"]>("lg");
  readonly border = input<IProps["border"]>();
  readonly disableCloseOnBackdrop = input(false, { transform: booleanAttribute });
  readonly disableCloseOnEsc = input(false, { transform: booleanAttribute });
  readonly config = input<IProps["config"]>();
  /** Panel `document.body` içinde durduğu için sınıf ve stil ayrı verilir. */
  readonly panelClass = input<string>();
  readonly panelStyle = input<Record<string, string | number> | null>(null);
  readonly role = input("dialog");
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });
  /** Kullanıcı kapat düğmesi, Escape ya da arka planla kapatınca çalışır. */
  readonly close = output<void>();

  // refs
  private readonly _modal = viewChild<ElementRef<HTMLElement>>("modal");
  protected readonly _modalClassName = computed(() =>
    [
      "har-modal",
      `size-${this.size() ?? "lg"}`,
      ...Utils.GetClassName(undefined, undefined, undefined, this.border()),
      this.panelClass(),
    ]
      .filter(Boolean)
      .join(" "),
  );

  // states
  private readonly depth = signal(0);

  // hooks
  private readonly uid = UID.Next("har-modal");
  protected readonly t = useTranslation<IModalLocale>(() => this.config()?.locale, { tr: ModalTR, en: ModalEN }).t;
  protected readonly presence = usePresence(this.open, {
    exitMs: EXIT_MS,
    onEntered: () => {
      const modal = this._modal()?.nativeElement ?? null;
      (OVERLAY.GetFocusable(modal)[0] ?? modal)?.focus({ preventScroll: true });
    },
  });

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly titleId = `${this.uid}-title`;
  protected readonly descriptionId = `${this.uid}-description`;
  protected readonly zIndex = computed(() => BASE_Z + this.depth() * 10);

  constructor() {
    // effects
    // Açıkken kaydırmayı kilitle ve klavyeyi dinle; kapanınca odağı geri ver
    effect((onCleanup) => {
      if (!this.presence.active()) return;

      const previousFocus = document.activeElement as HTMLElement | null;
      const unlockScroll = OVERLAY.LockScroll();
      modalStack.push(this);
      this.depth.set(modalStack.length - 1);
      document.addEventListener("keydown", this.handleKeys);

      onCleanup(() => {
        document.removeEventListener("keydown", this.handleKeys);
        modalStack.splice(modalStack.lastIndexOf(this), 1);
        unlockScroll();
        previousFocus?.focus({ preventScroll: true });
      });
    });
  }

  // methods
  protected requestClose() {
    this.close.emit();
    this.open.set(false);
  }

  protected handleBackdrop() {
    if (this.disableCloseOnBackdrop() || getInnerOverlay()) return;
    this.requestClose();
  }

  protected handleTransitionEnd(event: TransitionEvent) {
    if (event.target === event.currentTarget && !this.open()) this.presence.finishExit();
  }

  private readonly handleKeys = (event: KeyboardEvent) => {
    // Üst üste açık modallarda klavye yalnızca en üsttekine aittir
    if (modalStack[modalStack.length - 1] !== this) return;

    const overlay = getInnerOverlay();

    if (event.key === "Tab") {
      if (overlay && OVERLAY.GetFocusable(overlay).length === 0) return;
      OVERLAY.TrapTab(event, overlay ?? this._modal()?.nativeElement ?? null);
      return;
    }

    if (event.key !== "Escape" || this.disableCloseOnEsc() || overlay) return;
    event.stopPropagation();
    this.requestClose();
  };
}
