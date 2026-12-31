import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/navigation/steps/styles.css";
import { getStepStatus, getStepsThemeStyle, resolveStepsOrientation } from "./helpers";
import type { StepStatus } from "./helpers";
import useStepFlow from "./useStepFlow";
import { HarButton } from "../../form/button";
import { HarIcon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IStepsLocale from "../../../libs/core/application/locales/steps/IStepsLocale";
import StepsEN from "../../../libs/core/application/locales/steps/en";
import StepsTR from "../../../libs/core/application/locales/steps/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";

const STATUS_LOCALE: Record<StepStatus, keyof IStepsLocale> = {
  pending: "Steps.Status.Pending",
  "in-progress": "Steps.Status.InProgress",
  completed: "Steps.Status.Completed",
};

/** İçine yazılan düğmeler Geri ve İleri düğmelerinin arasında durur. */
@Component({
  selector: "har-steps",
  imports: [HarButton, HarIcon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_stepsClassName()",
    "[style]": "_stepsStyle()",
    "[attr.name]": "null",
  },
  template: `
    @if (current(); as current) {
      <div class="sr-only" aria-live="polite">{{ announcement() }}</div>

      @if (config()?.header) {
        <div class="header">
          @if (current.icon) {
            <span class="icon-circle" aria-hidden="true">
              <svg [harIcon]="current.icon" [size]="22" fill="currentColor"></svg>
            </span>
          }
          <span class="header-copy">
            <span class="step">{{ stepLabel() }} {{ flow.activeStep() + 1 }}</span>
            <span class="title">{{ current.title }}</span>
          </span>
        </div>
        <div class="progress" aria-hidden="true">
          <span class="track"><span class="fill" [style.width.%]="percent()"></span></span>
        </div>
      } @else {
        <nav [attr.aria-label]="t('Steps.Label')">
          <ol class="steps">
            @for (step of steps(); track step.key || step.title || $index; let order = $index; let isLast = $last) {
              @let status = getStatus(order);
              <li class="item" [class]="status" [class.is-current]="order === flow.activeStep()">
                <button
                  type="button"
                  class="step-trigger"
                  [disabled]="flow.getAction(order) === 'blocked'"
                  [attr.aria-current]="order === flow.activeStep() ? 'step' : null"
                  [attr.aria-label]="stepLabel() + ' ' + (order + 1) + ': ' + step.title + ', ' + t(STATUS_LOCALE[status])"
                  (click)="flow.requestStep(order)"
                >
                  <span class="item-icon" [class]="status" aria-hidden="true">
                    @if (status === "completed") {
                      <svg class="check" harIcon="Check" [size]="16" fill="currentColor"></svg>
                    } @else if (step.icon) {
                      <svg class="glyph" [harIcon]="step.icon" [size]="16" fill="currentColor"></svg>
                    } @else {
                      <span class="dot"></span>
                    }
                  </span>
                  <span class="item-informations">
                    <span class="title">{{ step.title }}</span>
                    @if (step.description) {
                      <span class="description">{{ step.description }}</span>
                    }
                  </span>
                </button>
                @if (!isLast) {
                  <span class="connector" [class]="status" aria-hidden="true"></span>
                }
              </li>
            }
          </ol>
        </nav>

        <div class="mobile-progress" aria-hidden="true">
          <span class="track"><span class="fill" [style.width.%]="percent()"></span></span>
        </div>
      }

      <div class="content">
        <!-- Adım değişince panel baştan kurulur ki giriş animasyonu çalışsın -->
        @for (step of [current]; track step.key || flow.activeStep()) {
          @let panel = step.content ?? content();
          <div class="panel"
            ><ng-container
              [ngTemplateOutlet]="CONTENT.Template(panel)"
              [ngTemplateOutletContext]="{ $implicit: step, index: flow.activeStep(), errors: flow.errors() }"
            />{{ CONTENT.Text(panel) }}</div
          >
        }

        @if (!config()?.isAutomatic) {
          <div class="buttons">
            @if (flow.activeStep() > 0) {
              <button harButton variant="outlined" color="gray" (click)="flow.requestStep(flow.activeStep() - 1)">{{
                labels()?.back ?? t("Steps.Button.Back")
              }}</button>
            }
            <ng-content />
            @if (flow.activeStep() < flow.stepCount() - 1) {
              <button harButton color="primary" (click)="flow.requestStep(flow.activeStep() + 1)">{{
                labels()?.next ?? t("Steps.Button.Next")
              }}</button>
            }
          </div>
        }
      </div>
    }
  `,
})
export class HarSteps {
  readonly name = input.required<IProps["name"]>();
  readonly steps = input.required<IProps["steps"]>();
  readonly currentStep = input<IProps["currentStep"]>();
  readonly content = input<IProps["content"]>();
  readonly validation = input<IProps["validation"]>();
  readonly variant = input<IProps["variant"]>();
  readonly direction = input<IProps["direction"]>();
  readonly config = input<IProps["config"]>();
  readonly labels = input<IProps["labels"]>();
  readonly currentStepChange = output<number>();

  // refs
  protected readonly _stepsClassName = computed(
    () =>
      `har-steps ${this.config()?.header ? "is-header" : `is-${resolveStepsOrientation(this.variant(), this.direction())}`}`,
  );
  protected readonly _stepsStyle = computed(() => getStepsThemeStyle(this.config()?.theme));

  // hooks
  protected readonly t = useTranslation<IStepsLocale>(() => this.config()?.locale, { tr: StepsTR, en: StepsEN }).t;
  protected readonly flow = useStepFlow({
    name: this.name,
    steps: this.steps,
    currentStep: this.currentStep,
    validation: this.validation,
    isAutomatic: () => Boolean(this.config()?.isAutomatic),
    onChange: (step) => this.currentStepChange.emit(step),
  });

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly STATUS_LOCALE = STATUS_LOCALE;
  protected readonly current = computed(() => this.steps().at(this.flow.activeStep()));
  protected readonly stepLabel = computed(() => this.labels()?.step ?? this.t("Steps.Step"));
  protected readonly percent = computed(() => ((this.flow.activeStep() + 1) / this.flow.stepCount()) * 100);
  protected readonly announcement = computed(() => {
    const title = this.current()?.title;
    const position = `${this.flow.activeStep() + 1} ${this.t("Steps.Of")} ${this.flow.stepCount()}`;
    return `${this.stepLabel()} ${position}${title ? `, ${title}` : ""}`;
  });

  // methods
  protected getStatus(order: number) {
    return getStepStatus(this.flow.activeStep(), order);
  }
}
