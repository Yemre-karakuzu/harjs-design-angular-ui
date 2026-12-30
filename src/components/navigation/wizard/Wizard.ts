import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/navigation/wizard/styles.css";
import { resolveWizardLocale } from "./helpers";
import { HarParagraph, HarTitle } from "../../data-display/typography";
import { HarButton } from "../../form/button";
import { HarIcon } from "../../icons";
import { HarFlex } from "../../layout/grid-system";
import { getStepStatus } from "../steps/helpers";
import type { StepStatus } from "../steps/helpers";
import useStepFlow from "../steps/useStepFlow";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IWizardLocale from "../../../libs/core/application/locales/wizard/IWizardLocale";
import WizardEN from "../../../libs/core/application/locales/wizard/en";
import WizardTR from "../../../libs/core/application/locales/wizard/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";

const STATUS_LOCALE: Record<StepStatus, keyof IWizardLocale> = {
  pending: "Wizard.Status.Pending",
  "in-progress": "Wizard.Status.InProgress",
  completed: "Wizard.Status.Completed",
};

@Component({
  selector: "har-wizard",
  imports: [HarButton, HarFlex, HarIcon, HarParagraph, HarTitle, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-wizard", "[attr.title]": "null", "[attr.name]": "null" },
  template: `
    <div class="sr-only" aria-live="polite">{{ announcement() }}</div>
    <aside class="side-bar">
      <har-flex flexDirection="column" gap="var(--space-16)">
        <h3 harTitle size="lg" fontWeight="600">{{ flowTitle() }}</h3>
        @if (description()) {
          <p harParagraph size="sm">{{ description() }}</p>
        }
        <div class="divider"></div>
        @if (flow.stepCount() === 0) {
          <p harParagraph size="sm">{{ t("Wizard.Empty") }}</p>
        } @else {
          <ol #stepList class="steps" [attr.aria-label]="t('Wizard.Steps')">
            <li
              #indicator
              class="active-indicator"
              [class.is-instant]="instant()"
              role="presentation"
              aria-hidden="true"
            ></li>
            @for (step of steps(); track step.key || step.title || $index; let order = $index) {
              @let status = getStatus(order);
              <li #item class="step-item" [class]="status" [class.is-current]="order === flow.activeStep()">
                <button
                  type="button"
                  class="step-trigger"
                  [disabled]="flow.getAction(order) === 'blocked'"
                  [attr.aria-current]="order === flow.activeStep() ? 'step' : null"
                  [attr.aria-label]="step.title + ', ' + t(STATUS_LOCALE[status])"
                  (click)="flow.requestStep(order)"
                >
                  <span class="status-icon" [class]="status" aria-hidden="true">
                    @if (status === "completed") {
                      <svg harIcon="CheckCircle-Fill" [size]="16" fill="var(--color-icon-success)"></svg>
                    } @else if (status === "pending") {
                      <svg [harIcon]="step.icon ?? 'Circle'" [size]="16" fill="var(--color-icon-tertiary)"></svg>
                    } @else if (step.icon) {
                      <svg [harIcon]="step.icon" [size]="16" fill="var(--color-icon-brand)"></svg>
                    } @else {
                      <svg class="is-spinning" harIcon="Spinner" [size]="16" fill="var(--color-icon-brand)"></svg>
                    }
                  </span>
                  <span class="step-title">{{ step.title }}</span>
                  @if (order === flow.activeStep()) {
                    <span class="caret" aria-hidden="true">
                      <svg harIcon="CaretRight" [size]="16" fill="var(--color-icon-tertiary)"></svg>
                    </span>
                  }
                </button>
              </li>
            }
          </ol>
        }
      </har-flex>
    </aside>

    <div class="panel">
      <div class="header">
        <h3 harTitle size="lg">{{ current()?.title ?? flowTitle() }}</h3>

        <div class="header-right">
          <div
            class="progress"
            role="progressbar"
            [attr.aria-label]="t('Wizard.Progress')"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-valuenow]="round(percent())"
          >
            <div class="track"><div class="fill" [style.width.%]="percent()"></div></div>
            <span>{{ current() ? flow.activeStep() + 1 : 0 }}/{{ flow.stepCount() }} {{ t("Wizard.Title.Complete") }}</span>
          </div>
        </div>
      </div>

      <div class="content">
        <!-- Adım değişince panel baştan kurulur ki giriş animasyonu çalışsın -->
        @for (step of panels(); track step.key || flow.activeStep()) {
          @let panel = step.content ?? content();
          <div class="panel-body"
            ><ng-container
              [ngTemplateOutlet]="CONTENT.Template(panel)"
              [ngTemplateOutletContext]="{ $implicit: step, index: flow.activeStep(), errors: flow.errors() }"
            />{{ CONTENT.Text(panel) }}</div
          >
        } @empty {
          <p harParagraph size="sm">{{ t("Wizard.Empty") }}</p>
        }
      </div>

      @if (current()) {
        <div class="footer">
          <har-flex flexDirection="row" gap="var(--space-12)">
            @if (flow.activeStep() > 0) {
              <button harButton variant="outlined" color="gray" (click)="flow.requestStep(flow.activeStep() - 1)">{{
                t("Wizard.Button.Back")
              }}</button>
            }
            @if (flow.activeStep() < flow.stepCount() - 1) {
              <button harButton color="primary" (click)="flow.requestStep(flow.activeStep() + 1)">{{
                t("Wizard.Button.NextStep")
              }}</button>
            } @else {
              <button harButton color="primary" (click)="handleComplete()">{{ t("Wizard.Button.Complete") }}</button>
            }
          </har-flex>
        </div>
      }
    </div>
  `,
})
export class HarWizard {
  readonly name = input.required<IProps["name"]>();
  readonly steps = input.required<IProps["steps"]>();
  readonly title = input<IProps["title"]>();
  readonly description = input<IProps["description"]>();
  readonly currentStep = input<IProps["currentStep"]>();
  readonly content = input<IProps["content"]>();
  readonly validation = input<IProps["validation"]>();
  readonly config = input<IProps["config"]>();
  readonly currentStepChange = output<number>();
  readonly completed = output<void>();

  // refs
  private readonly _stepList = viewChild<ElementRef<HTMLElement>>("stepList");
  private readonly _indicator = viewChild<ElementRef<HTMLElement>>("indicator");
  private readonly _items = viewChildren<ElementRef<HTMLElement>>("item");

  // states
  protected readonly instant = signal(true);

  // hooks
  protected readonly t = useTranslation<IWizardLocale>(() => resolveWizardLocale(this.config()?.locale), {
    tr: WizardTR,
    en: WizardEN,
  }).t;
  protected readonly flow = useStepFlow({
    name: this.name,
    steps: this.steps,
    currentStep: this.currentStep,
    validation: this.validation,
    onChange: (step) => this.currentStepChange.emit(step),
  });

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly STATUS_LOCALE = STATUS_LOCALE;
  protected readonly round = Math.round;
  protected readonly current = computed(() => this.steps().at(this.flow.activeStep()));
  protected readonly panels = computed(() => [this.current() ?? []].flat());
  protected readonly flowTitle = computed(() => this.title() ?? this.t("Wizard.Title"));
  protected readonly percent = computed(() => {
    const count = this.flow.stepCount();
    return count > 0 ? ((this.flow.activeStep() + 1) / count) * 100 : 0;
  });
  protected readonly announcement = computed(() => {
    const current = this.current();
    if (!current) return this.t("Wizard.Empty");
    return `${this.flow.activeStep() + 1}/${this.flow.stepCount()}${current.title ? `, ${current.title}` : ""}`;
  });

  constructor() {
    // hooks
    const destroyRef = inject(DestroyRef);

    // effects
    // İlk yerleşim geçişsiz yapılır
    afterNextRender(() => {
      const frame = window.requestAnimationFrame(() => this.instant.set(false));
      destroyRef.onDestroy(() => window.cancelAnimationFrame(frame));
    });

    afterRenderEffect(() => {
      this.flow.activeStep();
      this._items();
      untracked(() => this.placeIndicator());
    });

    // Liste boyutu değişince gösterge yeniden ölçülür
    afterRenderEffect((onCleanup) => {
      const list = this._stepList()?.nativeElement;
      if (!list) return;

      const observer = new ResizeObserver(() => this.placeIndicator());
      observer.observe(list);
      onCleanup(() => observer.disconnect());
    });
  }

  // methods
  // Caner: aktif adım zemini yeni adıma kayar (260ms emphasized).
  private placeIndicator() {
    const indicator = this._indicator()?.nativeElement;
    const target = this._items()[this.flow.activeStep()]?.nativeElement;
    if (!indicator || !target) return;

    indicator.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
    indicator.style.width = `${target.offsetWidth}px`;
    indicator.style.height = `${target.offsetHeight}px`;
  }

  protected getStatus(order: number) {
    return getStepStatus(this.flow.activeStep(), order);
  }

  protected handleComplete() {
    this.flow.complete(() => this.completed.emit());
  }
}
