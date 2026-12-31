import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import "../../../assets/css/components/form/rating/styles.css";
import { clampRating, getCount, getItemFill, getItemValues, getNextRating } from "./helpers";
import { HarIcon } from "../../icons";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IRatingLocale from "../../../libs/core/application/locales/rating/IRatingLocale";
import RatingEN from "../../../libs/core/application/locales/rating/en";
import RatingTR from "../../../libs/core/application/locales/rating/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

@Component({
  selector: "har-rating",
  imports: [NgTemplateOutlet, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarRating), multi: true }],
  host: {
    "[class]": "_ratingClassName()",
    // Bu nitelikler kök yerine radio grubuna gider
    "[attr.name]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    <ng-template #shape let-item>
      <ng-container [ngTemplateOutlet]="CONTENT.Template(getIcon(item))" />
      @if (CONTENT.IconName(getIcon(item)); as name) {
        <svg [harIcon]="name"></svg>
      } @else {
        {{ CONTENT.Text(getIcon(item)) }}
      }
    </ng-template>

    @if (label()) {
      <span [id]="uid + '-label'" class="label">{{ label() }}</span>
    }

    <div
      class="control"
      [id]="uid + '-control'"
      [attr.role]="readOnly() ? 'img' : 'radiogroup'"
      [attr.aria-label]="controlLabel()"
      [attr.aria-labelledby]="controlLabelledBy()"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-required]="(!readOnly() && required()) || null"
      [attr.aria-invalid]="(!readOnly() && !!validation()?.text) || null"
      [attr.aria-disabled]="(!readOnly() && isDisabled()) || null"
      (pointerleave)="handleHover(null)"
    >
      @for (item of items(); track item.order) {
        <span class="item" [class.is-half]="half()">
          @if (item.fill < 100) {
            <span class="shape" aria-hidden="true">
              <ng-container [ngTemplateOutlet]="shape" [ngTemplateOutletContext]="{ $implicit: item.order }" />
            </span>
          }
          @if (item.fill > 0) {
            <span
              class="shape is-filled"
              [class.is-partial]="item.fill < 100"
              aria-hidden="true"
              [style.--_rating-fill]="item.fill < 100 ? item.fill + '%' : null"
            >
              <ng-container [ngTemplateOutlet]="shape" [ngTemplateOutletContext]="{ $implicit: item.order }" />
            </span>
          }
          @if (!readOnly()) {
            @for (option of item.values; track option) {
              <input
                type="radio"
                [name]="name() ?? uid"
                [value]="option"
                [checked]="option === current()"
                [disabled]="isDisabled()"
                [required]="required()"
                [attr.aria-label]="getValueText(option)"
                (change)="handleSelect(option)"
                (click)="handleClick(option)"
                (keydown)="handleKeyDown($event)"
                (pointerenter)="handlePointerEnter($event, option)"
              />
            }
          }
        </span>
      }
    </div>

    @if (readOnly() && name()) {
      <input type="hidden" [name]="name()" [value]="current()" [disabled]="isDisabled()" />
    }
    @if (description()) {
      <span [id]="uid + '-description'" class="description">{{ description() }}</span>
    }
    @if (validation()?.text) {
      <div [id]="uid + '-error'" class="har-validation-text">{{ validation()?.text }}</div>
    }
  `,
})
export class HarRating extends HarControl<number> {
  readonly value = model<number>(0);
  readonly label = input<IProps["label"]>();
  readonly description = input<IProps["description"]>();
  readonly color = input<IProps["color"]>("primary");
  readonly size = input<IProps["size"]>("md");
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly name = input<IProps["name"]>();
  readonly validation = input<IProps["validation"]>();
  readonly config = input<IProps["config"]>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  /** Fare bir değerin üstüne gelince o değerle, ayrılınca `null` ile çalışır. */
  readonly hoverChange = output<number | null>();

  // refs
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // states
  private readonly hovered = signal<number | null>(null);

  // hooks
  protected readonly uid = UID.Next("har-rating");
  private readonly t = useTranslation<IRatingLocale>(() => this.config()?.locale, { tr: RatingTR, en: RatingEN }).t;

  // variables
  protected readonly CONTENT = CONTENT;
  private readonly count = computed(() => getCount(this.config()?.count));
  protected readonly half = computed(() => this.config()?.half ?? false);
  protected readonly current = computed(() => clampRating(this.value() ?? 0, this.count()));
  protected readonly items = computed(() => {
    const hovered = this.hovered();
    const displayed =
      !this.isDisabled() && !this.readOnly() && hovered !== null ? clampRating(hovered, this.count()) : this.current();

    return Array.from({ length: this.count() }, (_, index) => ({
      order: index + 1,
      fill: getItemFill(index + 1, displayed, this.config()?.highlight ?? "fill"),
      values: getItemValues(index + 1, this.half()),
    }));
  });

  private readonly labelledBy = computed(
    () => this.ariaLabelledBy() ?? (this.label() && !this.ariaLabel() ? `${this.uid}-label` : undefined),
  );
  protected readonly controlLabelledBy = computed(() => {
    const labelledBy = this.labelledBy();
    return labelledBy && this.readOnly() ? `${labelledBy} ${this.uid}-control` : labelledBy;
  });
  protected readonly controlLabel = computed(() => {
    const label = this.ariaLabel();
    if (!this.readOnly()) return label ?? (this.labelledBy() ? undefined : this.t("Rating.Label"));

    const text = this.getValueText(this.current());
    return label ? `${label}: ${text}` : text;
  });
  protected readonly describedBy = computed(
    () =>
      [
        this.ariaDescribedBy(),
        this.description() ? `${this.uid}-description` : undefined,
        this.validation()?.text ? `${this.uid}-error` : undefined,
      ]
        .filter(Boolean)
        .join(" ") || null,
  );
  protected readonly _ratingClassName = computed(() =>
    [
      "har-rating",
      ...Utils.GetClassName(
        undefined,
        undefined,
        this.validation()?.text ? "red" : this.color(),
        undefined,
        this.size(),
      ),
      this.isDisabled() ? "is-disabled" : undefined,
      this.config()?.icon !== undefined ? "has-custom-icon" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );

  // methods
  writeValue(value: number | null | undefined) {
    this.value.set(value ?? 0);
  }

  protected getIcon(item: number) {
    const icon = this.config()?.icon ?? "Star-Fill";
    return typeof icon === "function" ? icon(item) : icon;
  }

  protected getValueText(rating: number): string {
    const { texts, locale = "tr" } = this.config() ?? {};
    return (
      texts?.value?.(rating, this.count()) ??
      this.t("Rating.Value", rating.toLocaleString(locale, { maximumFractionDigits: 2 }), this.count())
    );
  }

  protected handleHover(next: number | null) {
    if (this.readOnly() || next === this.hovered()) return;
    this.hovered.set(next);
    this.hoverChange.emit(next);
  }

  // Dokunmada önizleme parmak kalkınca takılı kalır; yalnız fare ve kalemde gösterilir
  protected handlePointerEnter(event: PointerEvent, option: number) {
    if (event.pointerType !== "touch") this.handleHover(option);
  }

  protected handleSelect(next: number) {
    if (next === this.current()) return;
    this.value.set(next);
    this.notify(next);
  }

  // Seçili radio'ya tıklamak change üretmez; temizleme bu yüzden click ile yakalanır.
  protected handleClick(option: number) {
    if (!this.config()?.clear || option !== this.current()) return;
    // Fare hâlâ üstündeyken önizleme, temizlenen puanı dolu göstermesin
    this.handleHover(null);
    this.handleSelect(0);
  }

  // Native radio okları sondan başa sarar ve tarayıcıya göre değişir; puanda sınırda durması gerekir.
  protected handleKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const next = getNextRating(this.current(), event.key, {
      count: this.count(),
      half: this.half(),
      clear: this.config()?.clear ?? false,
      rtl: getComputedStyle(this._host).direction === "rtl",
    });
    if (next === undefined) return;

    event.preventDefault();
    this.handleHover(null);
    this.handleSelect(next);
    // 0 değerinin radio'su yoktur, odak ilk seçenekte kalır
    const target = next || getItemValues(1, this.half())[0];
    this._host.querySelector<HTMLInputElement>(`input[type="radio"][value="${target}"]`)?.focus();
  }
}
