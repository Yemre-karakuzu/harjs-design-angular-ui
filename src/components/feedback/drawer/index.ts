import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/drawer/styles.css";
import { HarTabs } from "../../data-display/tabs";
import { clampIndex, readStoredIndex, writeStoredIndex } from "../../data-display/tabs/helpers";
import { HarTitle } from "../../data-display/typography";
import { HarButton } from "../../form/button";
import { HarIcon } from "../../icons";
import type { ValidationProps } from "../../../libs/infrastructure/types";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useValidation from "../../../libs/core/application/hooks/useValidation";
import type IDrawerLocale from "../../../libs/core/application/locales/drawer/IDrawerLocale";
import DrawerEN from "../../../libs/core/application/locales/drawer/en";
import DrawerTR from "../../../libs/core/application/locales/drawer/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

const EXIT_MS = 260;

/** Çekmecenin üstünde açılan katmanlar; açıkken Escape ve Tab onlara aittir. */
const INNER_OVERLAYS = ".har-select-options, .har-date-calendar, .har-popover";

const getInnerOverlay = () => document.querySelector<HTMLElement>(INNER_OVERLAYS);

@Component({
  selector: "har-drawer",
  imports: [HarButton, HarIcon, HarPortal, HarTabs, HarTitle, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // İçerik body'ye taşınır; kök eleman yerleşimde yer kaplamaz
  host: {
    "[style.display]": "'contents'",
    "[attr.title]": "null",
    "[attr.name]": "null",
    "[attr.role]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    <ng-template #own><ng-content /></ng-template>
    <ng-template #x><svg harIcon="X" [size]="20"></svg></ng-template>

    <div
      *harPortal="presence.mounted()"
      class="har-drawer-wrapper"
      [class]="open() ? 'opened' : 'closed'"
      [class.is-entered]="open() && entered()"
      [attr.aria-hidden]="!open()"
    >
      <div class="har-drawer-bg" (click)="handleBackdrop()"></div>

      <div
        #drawer
        [class]="_drawerClassName()"
        [style]="panelStyle()"
        [attr.role]="role()"
        [attr.aria-modal]="open() || null"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledBy() ?? (title() ? uid + '-title' : null)"
        [attr.aria-describedby]="ariaDescribedBy()"
        tabindex="-1"
      >
        <div class="header" [class.bare]="!title()">
          @if (title()) {
            <h4 harTitle [id]="uid + '-title'" size="md">{{ title() }}</h4>
          }
          <button
            harButton
            class="close"
            variant="borderless"
            color="gray"
            size="sm"
            shape="square"
            [icon]="{ element: x }"
            [attr.aria-label]="t('Drawer.Close')"
            (click)="requestClose()"
          ></button>
        </div>

        @if (open()) {
          <div class="content" [class.free]="config()?.freeContent">
            @if ((tabs()?.length ?? 0) > 1) {
              <har-tabs
                [name]="name() ?? uid"
                [tabs]="tabs()!"
                [content]="content() ?? own"
                [variant]="config()?.tabs?.variant ?? 'underline'"
                [orientation]="config()?.tabs?.orientation ?? 'vertical'"
                [config]="config()?.tabs?.config"
                [activeTab]="currentTab()"
                [_errors]="errors()"
                (activeTabChange)="selectTab($event)"
                (close)="close.emit($event)"
              />
            } @else {
              @let panel = tabs()?.[0]?.content ?? content() ?? own;
              <ng-container
                [ngTemplateOutlet]="CONTENT.Template(panel)"
                [ngTemplateOutletContext]="{ $implicit: tabs()?.[0], index: 0, errors: errors() }"
              />{{ CONTENT.Text(panel) }}
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class HarDrawer {
  readonly open = model(false);
  readonly title = input<IProps["title"]>();
  readonly name = input<IProps["name"]>();
  readonly size = input<IProps["size"]>("2xl");
  readonly placement = input<IProps["placement"]>("right");
  readonly tabs = input<IProps["tabs"]>();
  readonly activeTab = input<IProps["activeTab"]>();
  readonly content = input<IProps["content"]>();
  readonly border = input<IProps["border"]>();
  readonly validation = input<IProps["validation"]>();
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

  readonly activeTabChange = output<number>();
  /** Çekmece ya da bir sekme kapatılırken; sekmenin sırasını verir. */
  readonly close = output<number>();

  // refs
  private readonly _drawer = viewChild<ElementRef<HTMLElement>>("drawer");
  protected readonly _drawerClassName = computed(() =>
    [
      "har-drawer",
      `size-${this.size() ?? "2xl"}`,
      this.placement() === "left" ? "is-left" : "is-right",
      ...Utils.GetClassName(undefined, undefined, undefined, this.border()),
      this.panelClass(),
    ]
      .filter(Boolean)
      .join(" "),
  );

  // states
  /** Seçilen ya da saklanan sekme; seçilene kadar `config.tabs.defaultActiveTab` geçerlidir. */
  private readonly selected = signal<number | null>(null);
  /** Taraf değişince çekmece yeni kenardan yeniden girer; geçiş bitene kadar `false` kalır. */
  private readonly placed = signal(true);

  // variables
  protected readonly currentTab = computed(() =>
    clampIndex(
      this.activeTab() ?? this.selected() ?? this.config()?.tabs?.defaultActiveTab ?? 0,
      this.tabs()?.length ?? 0,
    ),
  );

  // hooks
  protected readonly uid = UID.Next("har-drawer");
  protected readonly t = useTranslation<IDrawerLocale>(() => this.config()?.locale, { tr: DrawerTR, en: DrawerEN }).t;
  private readonly flow = useValidation<object>(
    () => this.validation()?.data ?? {},
    () => (this.validation()?.rules ?? []) as unknown as ValidationProps<object>[],
    () => this.currentTab() + 1,
  );
  protected readonly presence = usePresence(this.open, {
    exitMs: EXIT_MS,
    onEntered: () => {
      const drawer = this._drawer()?.nativeElement ?? null;
      (OVERLAY.GetFocusable(drawer)[0] ?? drawer)?.focus({ preventScroll: true });
    },
  });

  // variables -> Template
  protected readonly CONTENT = CONTENT;
  protected readonly errors = this.flow.errors as () => Record<string, string | undefined>;
  protected readonly entered = computed(() => this.presence.entered() && this.placed());

  constructor() {
    // effects
    // Saklanan sekme sunucuda bilinemez; ilk render'dan sonra okunur
    afterNextRender(() => {
      const name = this.name();
      if (this.activeTab() !== undefined || !name) return;
      const stored = readStoredIndex(name, this.tabs()?.length ?? 0);
      if (stored !== null) this.selected.set(stored);
    });

    let _placement: IProps["placement"];
    effect((onCleanup) => {
      const placement = this.placement();
      const isMoved = _placement !== undefined && _placement !== placement;
      _placement = placement;
      if (!isMoved || !untracked(this.presence.active)) return;

      this.placed.set(false);
      onCleanup(OVERLAY.AfterPaint(() => this.placed.set(true)));
    });

    // Açıkken kaydırmayı kilitle ve klavyeyi dinle; kapanınca odağı geri ver
    effect((onCleanup) => {
      if (!this.presence.active()) return;

      const previousFocus = document.activeElement as HTMLElement | null;
      const unlockScroll = OVERLAY.LockScroll();
      document.addEventListener("keydown", this.handleKeys);

      onCleanup(() => {
        document.removeEventListener("keydown", this.handleKeys);
        unlockScroll();
        previousFocus?.focus({ preventScroll: true });
      });
    });
  }

  // methods
  protected selectTab(index: number) {
    if (this.activeTab() === undefined) this.selected.set(index);
    const name = this.name();
    if (name) writeStoredIndex(name, index);
    this.activeTabChange.emit(index);
  }

  protected requestClose() {
    const finish = () => {
      this.close.emit(this.currentTab());
      this.open.set(false);
      this.flow.setSubmit(false);
    };

    if (!this.validation()) {
      finish();
      return;
    }

    this.flow.onSubmit((result) => {
      if (result) finish();
    });
  }

  protected handleBackdrop() {
    if (!this.disableCloseOnBackdrop()) this.requestClose();
  }

  private readonly handleKeys = (event: KeyboardEvent) => {
    const overlay = getInnerOverlay();

    if (event.key === "Tab") {
      if (overlay && OVERLAY.GetFocusable(overlay).length === 0) return;
      OVERLAY.TrapTab(event, overlay ?? this._drawer()?.nativeElement ?? null);
      return;
    }

    if (event.key !== "Escape" || this.disableCloseOnEsc()) return;
    if (overlay || document.querySelector(".har-modal-wrapper.opened")) return;
    event.stopPropagation();
    this.requestClose();
  };
}
