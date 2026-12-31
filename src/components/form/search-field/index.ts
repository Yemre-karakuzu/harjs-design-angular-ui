import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  forwardRef,
  input,
  model,
  output,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import "../../../assets/css/components/form/search-field/styles.css";
import { HarIcon } from "../../icons";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ISearchFieldLocale from "../../../libs/core/application/locales/search-field/ISearchFieldLocale";
import SearchFieldEN from "../../../libs/core/application/locales/search-field/en";
import SearchFieldTR from "../../../libs/core/application/locales/search-field/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";

// Caner: büyüteç ve temizle ikonu Sm 16 / Md 20 / Lg 24px.
const ICON_SIZE = { sm: 16, md: 20, lg: 24 } as const;

@Component({
  selector: "har-search-field",
  imports: [HarIcon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarSearchField), multi: true }],
  host: {
    "[class]": "_searchFieldClassName()",
    // Bu nitelikler kök yerine input'a gider
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
    "[attr.autocomplete]": "null",
    "[attr.maxlength]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    @if (icon()) {
      <span class="search-icon" aria-hidden="true">
        <ng-container [ngTemplateOutlet]="CONTENT.Template(icon())" />
        @if (CONTENT.IconName(icon()); as name) {
          <svg [harIcon]="name" [size]="iconSize()"></svg>
        } @else {
          {{ CONTENT.Text(icon()) }}
        }
      </span>
    } @else {
      <svg class="search-icon" harIcon="MagnifyingGlass" [size]="iconSize()"></svg>
    }
    <input
      #input
      type="search"
      [value]="value()"
      [disabled]="isDisabled()"
      [readOnly]="readOnly()"
      [required]="required()"
      [attr.id]="id()"
      [attr.name]="name()"
      [attr.placeholder]="placeholder()"
      [attr.autocomplete]="autocomplete()"
      [attr.maxlength]="maxLength()"
      [attr.aria-label]="ariaLabel() ?? (ariaLabelledBy() ? null : t('SearchField.Label'))"
      [attr.aria-labelledby]="ariaLabelledBy()"
      [attr.aria-describedby]="ariaDescribedBy()"
      [attr.aria-keyshortcuts]="shortcut()?.length ? shortcut()?.join('+') : null"
      (input)="handleInput($event)"
    />
    @if (filled() && !isDisabled()) {
      <button type="button" class="clear" [attr.aria-label]="t('SearchField.Clear')" (click)="handleClear()">
        <svg harIcon="X" [size]="iconSize()"></svg>
      </button>
    }
    @if (!filled() && shortcut()?.length) {
      <span class="shortcut" aria-hidden="true">
        @for (key of shortcut(); track key) {
          <kbd class="keycap">{{ key }}</kbd>
        }
      </span>
    }
  `,
})
export class HarSearchField extends HarControl<string> {
  readonly value = model<string>("");
  readonly size = input<IProps["size"]>("md");
  readonly shortcut = input<IProps["shortcut"]>();
  readonly icon = input<IProps["icon"]>();
  readonly config = input<IProps["config"]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly id = input<string>();
  readonly name = input<string>();
  readonly placeholder = input<string>();
  readonly autocomplete = input<string>();
  readonly maxLength = input<number | string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  /** Temizle düğmesine basılınca çalışır; odak input'ta kalır. */
  readonly clear = output<void>();

  // refs
  private readonly _input = viewChild.required<ElementRef<HTMLInputElement>>("input");

  // hooks
  protected readonly t = useTranslation<ISearchFieldLocale>(() => this.config()?.locale, {
    tr: SearchFieldTR,
    en: SearchFieldEN,
  }).t;

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly iconSize = computed(() => ICON_SIZE[this.size() ?? "md"]);
  protected readonly filled = computed(() => Boolean(this.value()));
  protected readonly _searchFieldClassName = computed(() =>
    [
      "har-search-field",
      `size-${this.size() ?? "md"}`,
      this.filled() ? "is-filled" : undefined,
      this.isDisabled() ? "is-disabled" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );

  // methods
  writeValue(value: string | null | undefined) {
    this.value.set(value ?? "");
  }

  focus() {
    this._input().nativeElement.focus();
  }

  protected handleInput(event: Event) {
    this.change((event.target as HTMLInputElement).value);
  }

  protected handleClear() {
    this.change("");
    this.clear.emit();
    this.focus();
  }

  private change(next: string) {
    this.value.set(next);
    this.notify(next);
  }
}
