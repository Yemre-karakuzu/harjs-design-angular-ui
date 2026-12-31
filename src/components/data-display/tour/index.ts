import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/tour/styles.css";
import {
  clampTourStep,
  collectScrollParents,
  getTourNavState,
  getTourStorageKey,
  readTourSeen,
  resolveTourTarget,
  scrollTourTargetIntoView,
  shouldAutoOpenTour,
  writeTourSeen,
} from "./helpers";
import {
  TOUR_SPOTLIGHT_PADDING,
  TOUR_VIEWPORT_PADDING,
  calculateTourPosition,
  getSpotlightRect,
  getTourPanelFallbackPosition,
  intersectBoxes,
  rectToBox,
} from "./position";
import type { TourBox, TourPlacement } from "./position";
import { HarParagraph, HarTitle } from "../typography";
import { HarButton } from "../../form/button";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import useFollow from "../../../libs/core/application/hooks/useFollow";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ITourLocale from "../../../libs/core/application/locales/tour/ITourLocale";
import TourEN from "../../../libs/core/application/locales/tour/en";
import TourTR from "../../../libs/core/application/locales/tour/tr";
import { optionalBoolean } from "../../../libs/infrastructure/shared/INPUT";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import UID from "../../../libs/infrastructure/shared/UID";

const EXIT_MS = 180;

const placeAt = (
  node: HTMLElement | undefined,
  box: Partial<Pick<TourBox, "top" | "left" | "width" | "height">>,
) => {
  if (!node) return;
  Object.entries(box).forEach(([key, value]) => node.style.setProperty(key, `${value}px`));
};

@Component({
  selector: "har-tour",
  imports: [HarButton, HarParagraph, HarPortal, HarTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // İçerik body'ye taşınır; kök eleman yerleşimde yer kaplamaz
  host: { "[style.display]": "'contents'", "[attr.name]": "null" },
  template: `
    <div
      *harPortal="presence.visible() && steps().length > 0"
      class="har-tour"
      [class.is-entered]="presence.entered()"
      [attr.aria-hidden]="!isOpen()"
    >
      <div class="har-tour-blocker" [class.is-fallback]="!hasTarget()"></div>
      <div #spotlight class="har-tour-spotlight" [class.is-hidden]="!hasTarget()" aria-hidden="true"></div>

      <div
        #panel
        class="har-tour-panel"
        [class]="hasTarget() ? placement() : 'is-fallback'"
        [class.is-entered]="presence.entered()"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="current()?.title ? uid + '-title' : null"
        [attr.aria-describedby]="current()?.description ? uid + '-description' : null"
        tabindex="-1"
      >
        <div class="sr-only" aria-live="polite">{{ announcement() }}</div>

        <div class="header">
          <span class="progress">{{ progress() }}</span>
          @if (current()?.title; as title) {
            <h4 harTitle [id]="uid + '-title'" size="md">{{ title }}</h4>
          }
        </div>

        @if (current()?.description; as description) {
          <p harParagraph [id]="uid + '-description'" class="description" size="sm">{{ description }}</p>
        }

        <div class="footer">
          @if (nav().showSkip) {
            <button harButton variant="borderless" color="gray" size="sm" (click)="dismiss('skip')">{{
              labels()?.skip ?? t("Tour.Button.Skip")
            }}</button>
          }

          <div class="actions">
            @if (nav().showPrevious) {
              <button harButton variant="outlined" color="gray" size="sm" (click)="commitStep(activeStep() - 1)">{{
                labels()?.previous ?? t("Tour.Button.Previous")
              }}</button>
            }
            @if (nav().showNext) {
              <button harButton color="primary" size="sm" (click)="commitStep(activeStep() + 1)">{{
                labels()?.next ?? t("Tour.Button.Next")
              }}</button>
            }
            @if (nav().showFinish) {
              <button harButton color="primary" size="sm" (click)="dismiss('finish')">{{
                labels()?.finish ?? t("Tour.Button.Finish")
              }}</button>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class HarTour {
  readonly steps = input.required<IProps["steps"]>();
  readonly open = input(undefined, { transform: optionalBoolean });
  readonly currentStep = input<IProps["currentStep"]>();
  readonly name = input<IProps["name"]>();
  readonly disableCloseOnEsc = input(false, { transform: booleanAttribute });
  readonly labels = input<IProps["labels"]>();
  readonly config = input<IProps["config"]>();

  readonly openChange = output<boolean>();
  readonly currentStepChange = output<number>();
  readonly skip = output<void>();
  readonly finish = output<void>();

  // refs
  private readonly _panel = viewChild<ElementRef<HTMLElement>>("panel");
  private readonly _spotlight = viewChild<ElementRef<HTMLElement>>("spotlight");

  // states
  private readonly internalOpen = signal(false);
  private readonly internalStep = signal(0);
  protected readonly placement = signal<TourPlacement>("bottom");
  protected readonly hasTarget = signal(false);

  // variables
  protected readonly isOpen = computed(() => this.steps().length > 0 && (this.open() ?? this.internalOpen()));
  protected readonly activeStep = computed(() =>
    clampTourStep(this.currentStep() ?? this.internalStep(), this.steps().length),
  );
  protected readonly current = computed(() => this.steps().at(this.activeStep()));

  // hooks
  protected readonly uid = UID.Next("har-tour");
  protected readonly t = useTranslation<ITourLocale>(() => this.config()?.locale, { tr: TourTR, en: TourEN }).t;
  protected readonly presence = usePresence(this.isOpen, { exitMs: EXIT_MS, onEntered: () => this.focusPanel() });

  // variables -> Texts
  protected readonly nav = computed(() => getTourNavState(this.activeStep(), this.steps().length));
  protected readonly progress = computed(() => `${this.activeStep() + 1} ${this.t("Tour.Of")} ${this.steps().length}`);
  protected readonly announcement = computed(() => {
    const title = this.current()?.title;
    return `${this.labels()?.step ?? this.t("Tour.Step")} ${this.progress()}${title ? `, ${title}` : ""}`;
  });

  constructor() {
    // effects
    // Hedef DOM ve localStorage ancak tarayıcıda hazır olduğu için ilk açılış kararı burada verilir
    afterNextRender(() => {
      if (this.open() !== undefined) return;
      const name = this.name();
      this.internalOpen.set(
        !name ||
          shouldAutoOpenTour({ once: this.config()?.once ?? true, seen: readTourSeen(getTourStorageKey(name)) }),
      );
    });

    // Açıkken klavyeyi dinle; kapanınca odağı geri ver
    effect((onCleanup) => {
      if (!this.presence.active()) return;

      const previousFocus = document.activeElement as HTMLElement | null;
      document.addEventListener("keydown", this.handleKeys);

      onCleanup(() => {
        document.removeEventListener("keydown", this.handleKeys);
        previousFocus?.focus({ preventScroll: true });
      });
    });

    // Adım değişince düğmeler de değişir; odak panelde kalsın
    afterRenderEffect(() => {
      this.activeStep();
      untracked(() => {
        if (this.presence.active() && this.presence.entered()) this.focusPanel();
      });
    });

    // Adımın hedefini görünür alana getir; hedef, panel ya da sayfa değiştikçe yerleşimi güncelle
    useFollow(this.presence.active, {
      targets: () => {
        this.config()?.padding;
        const panel = this._panel()?.nativeElement;
        const target = resolveTourTarget(this.current()?.target);
        if (panel && target) scrollTourTargetIntoView(target, TOUR_VIEWPORT_PADDING);
        return [panel, target];
      },
      update: () => this.updateLayout(),
    });
  }

  // methods
  private focusPanel() {
    const panel = this._panel()?.nativeElement ?? null;
    (OVERLAY.GetFocusable(panel)[0] ?? panel)?.focus({ preventScroll: true });
  }

  protected commitStep(step: number) {
    const next = clampTourStep(step, this.steps().length);
    if (next === this.activeStep()) return;
    if (this.currentStep() === undefined) this.internalStep.set(next);
    this.currentStepChange.emit(next);
  }

  protected dismiss(reason: "skip" | "finish") {
    const name = this.name();
    if (name) writeTourSeen(getTourStorageKey(name));
    if (this.open() === undefined) this.internalOpen.set(false);
    this.openChange.emit(false);
    if (reason === "finish") this.finish.emit();
    else this.skip.emit();
  }

  private readonly handleKeys = (event: KeyboardEvent) => {
    if (event.key === "Tab") {
      OVERLAY.TrapTab(event, this._panel()?.nativeElement ?? null);
      return;
    }

    if (event.key !== "Escape" || this.disableCloseOnEsc()) return;
    event.preventDefault();
    event.stopPropagation();
    this.dismiss("skip");
  };

  private updateLayout() {
    const panel = this._panel()?.nativeElement;
    const spotlight = this._spotlight()?.nativeElement;
    if (!panel) return;

    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const { width, height } = panel.getBoundingClientRect();
    const target = resolveTourTarget(this.current()?.target);
    this.hasTarget.set(target !== null);

    if (!target) {
      placeAt(panel, getTourPanelFallbackPosition({ width, height }, viewport));
      placeAt(spotlight, { top: 0, left: 0, width: 0, height: 0 });
      return;
    }

    const padding = this.config()?.padding ?? TOUR_SPOTLIGHT_PADDING;
    const targetBox = getSpotlightRect(rectToBox(target.getBoundingClientRect()), padding);
    let box = targetBox;

    // Hedefin kaydırılan bir alanın dışında kalan kısmı vurgulanmaz
    for (const parent of collectScrollParents(target)) {
      const clipped = intersectBoxes(box, rectToBox(parent.getBoundingClientRect()));
      if (!clipped) {
        box = targetBox;
        break;
      }
      box = clipped;
    }

    box = intersectBoxes(box, { top: 0, left: 0, ...viewport, right: viewport.width, bottom: viewport.height }) ?? box;

    const next = calculateTourPosition({
      triggerRect: box,
      panelRect: { width, height },
      placement: this.current()?.placement ?? "bottom",
      viewport,
    });

    placeAt(spotlight, { top: box.top, left: box.left, width: box.width, height: box.height });
    placeAt(panel, { top: next.top, left: next.left });
    this.placement.set(next.placement);
  }
}
