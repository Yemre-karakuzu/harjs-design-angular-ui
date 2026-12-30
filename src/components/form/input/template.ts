import { NgTemplateOutlet } from "@angular/common";
import { HarIcon } from "../../icons";
import { HarAttributes } from "../../../libs/core/application/hooks/HarAttributes";

// Input ile onu genişleten alanlar (Decimal, FormattedDecimal, Phone) aynı şablonu çizer.
export const INPUT_IMPORTS = [HarAttributes, HarIcon, NgTemplateOutlet] as const;

/** Etiket verilince kök, etiketi ve alanı saran `har-input-field`; verilmezse alanın kendisidir. */
export const INPUT_FRAME = `
  <ng-template #requiredMark>
    @if (hasRequiredMark()) {
      <span class="required" aria-hidden="true"> *</span>
    }
  </ng-template>

  @if (label()) {
    <label class="har-input-label" [attr.for]="inputId()"
      >{{ label() }}<ng-container [ngTemplateOutlet]="requiredMark"
    /></label>
    <div [class]="_wrapperClassName()" [style.margin-bottom]="_errorMargin()">
      <ng-container [ngTemplateOutlet]="body" />
    </div>
  } @else {
    <ng-container [ngTemplateOutlet]="body" />
  }
`;

export const INPUT_BODY = `
  <ng-content select="har-input-addon-before" />
  <div class="har-input">
    @if (icons().length > 0 || hasPasswordToggle()) {
      <div class="icon-element">
        <ng-content select="har-input-icon" />
        @if (hasPasswordToggle()) {
          <span class="icon end password-toggle">
            <button
              type="button"
              [attr.aria-label]="t(passwordVisible() ? 'Input.Password.Hide' : 'Input.Password.Show')"
              [attr.aria-pressed]="passwordVisible()"
              [disabled]="isDisabled()"
              (mousedown)="$event.preventDefault()"
              (click)="passwordVisible.set(!passwordVisible())"
            >
              <svg [harIcon]="passwordVisible() ? 'EyeSlash' : 'Eye'" [size]="16"></svg>
            </button>
          </span>
        }
      </div>
    }

    @if (!label() && placeholder()) {
      <label #floating [class]="hasText() ? 'visible' : 'hidden'" [style.max-width.px]="hasText() ? labelMaxWidth() : null"
        >{{ placeholder() }}<ng-container [ngTemplateOutlet]="requiredMark"
      /></label>
    }

    <div class="input" [style.width]="STYLE.ToLength(width())">
      <input
        #input
        [harAttributes]="inputAttributes()"
        [type]="inputType()"
        [value]="text()"
        [disabled]="isDisabled()"
        [readOnly]="readOnly()"
        [required]="required()"
        [style.clip-path]="_clipPath()"
        (input)="handleInput($event)"
        (keydown)="handleKeyDown($event)"
        (keyup)="handleKeyUp($event)"
        (click)="handleClick()"
        (blur)="handleBlur()"
      />
      @if (!isDisabled() && type() === "number") {
        <div class="handle-number-button">
          <span (click)="handleNumberChange(1)">
            <svg harIcon="ChevronUp" [size]="12" fill="var(--color-icon-secondary)"></svg>
          </span>
          <span (click)="handleNumberChange(-1)">
            <svg harIcon="ChevronDown" [size]="12" fill="var(--color-icon-secondary)"></svg>
          </span>
        </div>
      }
    </div>

    @if (validation()?.text) {
      <span class="har-validation-text">{{ validation()?.text }}</span>
    }
  </div>
  <ng-content select="har-input-addon-after" />
`;

export const INPUT_TEMPLATE = `${INPUT_FRAME}<ng-template #body>${INPUT_BODY}</ng-template>`;
