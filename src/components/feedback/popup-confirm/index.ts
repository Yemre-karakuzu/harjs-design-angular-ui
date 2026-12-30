import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  input,
  output,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/popup-confirm/styles.css";
import { getPopupConfirmConfig } from "./helpers";
import { normalizeStatus } from "../notification/helpers";
import { HarParagraph, HarTitle } from "../../data-display/typography";
import { HarButton } from "../../form/button";
import { HarIcon } from "../../icons";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IPopupConfirmLocale from "../../../libs/core/application/locales/popup-confirm/IPopupConfirmLocale";
import PopupConfirmTR from "../../../libs/core/application/locales/popup-confirm/tr";
import PopupConfirmEN from "../../../libs/core/application/locales/popup-confirm/en";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";

const EXIT_MS = 260;

let popupCount = 0;

@Component({
  selector: "har-popup-confirm",
  imports: [HarButton, HarIcon, HarParagraph, HarPortal, HarTitle, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // İçerik body'ye taşınır; kök eleman yerleşimde yer kaplamaz
  host: { "[style.display]": "'contents'", "[attr.title]": "null" },
  template: `
    <div *harPortal="presence.visible()" class="har-notification-popup-wrapper" [class.open]="presence.entered()">
      <div class="har-notification-popup-bg" (mousedown)="finish(false)"></div>

      <div
        #dialog
        class="har-notification-popup"
        [class.open]="presence.entered()"
        role="alertdialog"
        aria-modal="true"
        [attr.aria-labelledby]="uid + '-title'"
        [attr.aria-describedby]="message() ? uid + '-message' : null"
        tabindex="-1"
      >
        <div class="icon" [class]="visual().kind" aria-hidden="true">
          <svg [harIcon]="visual().icon" [size]="20"></svg>
        </div>

        <div class="content">
          <h4 harTitle class="title" [class]="visual().kind" [id]="uid + '-title'" size="md">{{ title() }}</h4>
          @if (message()) {
            <p harParagraph class="message" [id]="uid + '-message'" size="sm">{{ message() }}</p>
          }
        </div>

        <div class="footer">
          @if (buttons()?.cancel; as cancel) {
            <button
              harButton
              [variant]="cancel.variant ?? 'outlined'"
              [color]="cancel.color ?? 'gray'"
              [size]="cancel.size ?? 'md'"
              [border]="cancel.border"
              [icon]="cancel.icon"
              [shape]="cancel.shape"
              [align]="cancel.align"
              [config]="cancel.config"
              [spinner]="cancel.spinner"
              [fullWidth]="cancel.fullWidth"
              [upperCase]="cancel.upperCase"
              [loading]="cancel.loading"
              [disabled]="cancel.disabled"
              (click)="cancel.onClick?.($event); finish(false)"
            ><ng-container [ngTemplateOutlet]="CONTENT.Template(cancel.children)" />{{
              CONTENT.IsEmpty(cancel.children) ? t("PopupConfirm.Cancel") : CONTENT.Text(cancel.children)
            }}</button>
          }
          <button
            harButton
            [variant]="okay().variant"
            [color]="okay().color ?? visual().color"
            [size]="okay().size ?? 'md'"
            [border]="okay().border"
            [icon]="okay().icon"
            [shape]="okay().shape"
            [align]="okay().align"
            [config]="okay().config"
            [spinner]="okay().spinner"
            [fullWidth]="okay().fullWidth"
            [upperCase]="okay().upperCase"
            [loading]="okay().loading"
            [disabled]="okay().disabled"
            (click)="okay().onClick?.($event); finish(true)"
          ><ng-container [ngTemplateOutlet]="CONTENT.Template(okay().children)" />{{
            CONTENT.IsEmpty(okay().children) ? t("PopupConfirm.Okay") : CONTENT.Text(okay().children)
          }}</button>
        </div>
      </div>
    </div>
  `,
})
export class HarPopupConfirm {
  readonly title = input<IProps["title"]>("");
  readonly message = input<IProps["message"]>();
  readonly status = input<IProps["status"]>("information");
  readonly isOpen = input(false, { transform: booleanAttribute });
  readonly buttons = input<IProps["buttons"]>();
  readonly config = input<IProps["config"]>();
  /** Onayda `true`, iptal, Escape ve dışarı tıklamada `false` ile çalışır. */
  readonly confirm = output<boolean>();

  // refs
  private readonly _dialog = viewChild<ElementRef<HTMLElement>>("dialog");

  // hooks
  protected readonly uid = `har-popup-confirm-${++popupCount}`;
  protected readonly t = useTranslation<IPopupConfirmLocale>(() => this.config()?.locale, {
    tr: PopupConfirmTR,
    en: PopupConfirmEN,
  }).t;
  protected readonly presence = usePresence(this.isOpen, {
    exitMs: EXIT_MS,
    // Yıkıcı işlemde iptale, diğerlerinde onaya odaklan
    onEntered: () => {
      const dialog = this._dialog()?.nativeElement ?? null;
      const nodes = OVERLAY.GetFocusable(dialog);
      const target = this.visual().destructive && this.buttons()?.cancel ? nodes[0] : nodes[nodes.length - 1];
      (target ?? dialog)?.focus({ preventScroll: true });
    },
  });

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly okay = computed(() => this.buttons()?.okay ?? {});
  protected readonly visual = computed(() => {
    const status = this.status();
    return getPopupConfirmConfig(typeof status === "number" ? normalizeStatus(status) : status);
  });

  constructor() {
    // effects
    // Açıkken kaydırmayı kilitle ve klavyeyi dinle; kapanınca odağı geri ver
    effect((onCleanup) => {
      if (!this.presence.active()) return;

      const previousFocus = document.activeElement as HTMLElement | null;
      const unlockScroll = OVERLAY.LockScroll();
      document.addEventListener("keydown", this.handleKeys, true);

      onCleanup(() => {
        document.removeEventListener("keydown", this.handleKeys, true);
        unlockScroll();
        previousFocus?.focus({ preventScroll: true });
      });
    });
  }

  // methods
  protected finish(confirmed: boolean) {
    this.confirm.emit(confirmed);
  }

  private readonly handleKeys = (event: KeyboardEvent) => {
    if (event.key === "Tab") {
      OVERLAY.TrapTab(event, this._dialog()?.nativeElement ?? null);
      return;
    }

    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.finish(false);
  };
}
