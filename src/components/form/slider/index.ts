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
  signal,
  viewChild,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import "../../../assets/css/components/form/slider/styles.css";
import {
  findThumb,
  fromPercent,
  getKeyTarget,
  getRange,
  moveThumb,
  normalizeValues,
  pickStacked,
  resolveScale,
  toPercent,
} from "./helpers";
import type { SliderCollision } from "./helpers";
import { HarTooltip } from "../../feedback/tooltip";
import { HarIcon } from "../../icons";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ISliderLocale from "../../../libs/core/application/locales/slider/ISliderLocale";
import SliderEN from "../../../libs/core/application/locales/slider/en";
import SliderTR from "../../../libs/core/application/locales/slider/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

interface IDrag {
  pointerId: number;
  index: number;
  /** İşaretçinin tuttuğu nokta ile tutamağın merkezi arasındaki fark (yüzde). */
  offset: number;
  values: number[];
  moved: boolean;
}

const isSame = (first: number[], second: number[]) => first.every((item, index) => item === second[index]);

@Component({
  selector: "har-slider",
  imports: [HarIcon, HarTooltip, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarSlider), multi: true }],
  host: {
    "[class]": "_sliderClassName()",
    // Birden fazla tutamak tek bir alanın parçalarıdır; grup adı köke, tek değerde ad tutamağa yazılır
    "[attr.role]": "multiple() ? 'group' : null",
    "[attr.aria-label]": "multiple() ? ariaLabel() : null",
    "[attr.aria-labelledby]": "multiple() ? labelledBy() : null",
    "[attr.aria-describedby]": "null",
    "[attr.name]": "null",
  },
  template: `
    @if (label() || config()?.showValue) {
      <div class="header">
        @if (label()) {
          <span [id]="uid + '-label'" class="label" (click)="focus()">{{ label() }}</span>
        }
        @if (config()?.showValue) {
          <span class="value" aria-hidden="true">{{ valueText() }}</span>
        }
      </div>
    }

    <div class="body">
      <!-- Raya basmak odağı tutamaktan almasın diye mousedown engellenir -->
      <div
        class="control"
        (mousedown)="$event.preventDefault()"
        (pointerdown)="handlePointerDown($event)"
        (pointermove)="handlePointerMove($event)"
        (lostpointercapture)="handlePointerEnd($event)"
      >
        <div class="track"></div>
        <div #rail class="rail">
          <div
            class="range"
            [class.at-start]="range().start === 0"
            [class.at-end]="range().end === 100"
            [style]="_rangeStyle()"
          ></div>
          @for (mark of marks(); track mark.value) {
            <span
              class="mark"
              [class.is-filled]="mark.percent >= range().start && mark.percent <= range().end"
              [style]="getOffset(mark.percent)"
              aria-hidden="true"
            ></span>
          }
          <!-- Tutamağın kimliği sırasıdır; değer sürüklerken değişir -->
          @for (item of values(); track $index; let index = $index) {
            <div
              #thumb
              role="slider"
              class="thumb"
              [class.is-active]="activeIndex() === index"
              [id]="uid + '-thumb-' + index"
              [style]="getOffset(toPercent(item))"
              [attr.tabindex]="isDisabled() ? null : 0"
              [attr.aria-label]="getThumbLabel(index)"
              [attr.aria-labelledby]="getThumbLabelledBy(index)"
              [attr.aria-describedby]="describedBy()"
              [attr.aria-orientation]="orientation()"
              [attr.aria-valuenow]="item"
              [attr.aria-valuetext]="format(item)"
              [attr.aria-valuemin]="index > 0 ? values()[index - 1] : scale().min"
              [attr.aria-valuemax]="index < values().length - 1 ? values()[index + 1] : scale().max"
              [attr.aria-disabled]="isDisabled() || null"
              [attr.aria-readonly]="readOnly() || null"
              [attr.aria-invalid]="!!validation()?.text || null"
              (keydown)="handleKeyDown($event, index)"
              (focus)="handleFocus($event, index)"
              (blur)="focusedIndex.set(null)"
            >
              @if (config()?.thumb?.tooltip) {
                <har-tooltip
                  [text]="format(item)"
                  [open]="activeIndex() === null ? focusedIndex() === index : activeIndex() === index"
                  [direction]="horizontal() ? 'top' : 'right'"
                >
                  <ng-container [ngTemplateOutlet]="handle" [ngTemplateOutletContext]="{ $implicit: index }" />
                </har-tooltip>
              } @else {
                <ng-container [ngTemplateOutlet]="handle" [ngTemplateOutletContext]="{ $implicit: index }" />
              }
            </div>
          }
        </div>
      </div>

      @if (hasMarkLabel()) {
        <div class="marks" aria-hidden="true">
          <div class="labels">
            @for (mark of marks(); track mark.value) {
              @if (mark.label !== undefined) {
                <span class="mark-label" [style]="getOffset(mark.percent)">
                  <span
                    ><ng-container [ngTemplateOutlet]="CONTENT.Template(mark.label)" />{{
                      CONTENT.Text(mark.label)
                    }}</span
                  >
                </span>
              }
            }
          </div>
        </div>
      }
    </div>

    @if (name() && !isDisabled()) {
      @for (item of values(); track $index) {
        <input type="hidden" [name]="name()" [value]="item" />
      }
    }
    @if (validation()?.text) {
      <div [id]="uid + '-validation'" class="har-validation-text">{{ validation()?.text }}</div>
    }

    <ng-template #handle let-index>
      <span class="handle">
        @if (getIcon(index); as icon) {
          <span class="icon" aria-hidden="true">
            <ng-container [ngTemplateOutlet]="CONTENT.Template(icon)" />
            @if (CONTENT.IconName(icon); as name) {
              <svg [harIcon]="name"></svg>
            }
          </span>
        }
      </span>
    </ng-template>
  `,
})
export class HarSlider<T extends number | number[] = number | number[]> extends HarControl<T> {
  /** Tek değerde sayı, `multiple` ile küçükten büyüğe dizi. Verilmezse `min` ya da `[min, max]` sayılır. */
  readonly value = model<T>();
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly label = input<IProps["label"]>();
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("primary");
  readonly border = input<IProps["border"]>({ radius: "full" });
  readonly size = input<IProps["size"]>("md");
  readonly orientation = input<NonNullable<IProps["orientation"]>>("horizontal");
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly validation = input<IProps["validation"]>();
  readonly name = input<IProps["name"]>();
  readonly config = input<IProps["config"]>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  /** Sürükleme bırakıldığında ya da klavye adımından sonra bir kez çalışır. */
  readonly changeEnd = output<T>();

  // refs
  private readonly _rail = viewChild.required<ElementRef<HTMLElement>>("rail");
  private readonly _thumbs = viewChildren<ElementRef<HTMLElement>>("thumb");
  private _drag: IDrag | null = null;

  // states
  protected readonly activeIndex = signal<number | null>(null);
  protected readonly focusedIndex = signal<number | null>(null);

  // hooks
  protected readonly uid = UID.Next("har-slider");
  private readonly t = useTranslation<ISliderLocale>(() => this.config()?.locale, { tr: SliderTR, en: SliderEN }).t;

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly horizontal = computed(() => this.orientation() !== "vertical");
  private readonly interactive = computed(() => !this.isDisabled() && !this.readOnly());
  protected readonly scale = computed(() => {
    const { min, max, step } = this.config() ?? {};
    return resolveScale(min, max, step);
  });
  protected readonly values = computed(() => {
    const { min, max } = this.scale();
    const current: number | number[] = this.value() ?? (this.multiple() ? [min, max] : min);
    return normalizeValues(Array.isArray(current) ? current : [current], this.scale());
  });
  protected readonly valueText = computed(() =>
    this.values()
      .map((item) => this.format(item))
      .join(" – "),
  );
  protected readonly range = computed(() =>
    getRange(this.values(), this.config()?.origin ?? "start", this.scale()),
  );
  protected readonly marks = computed(() => {
    const { min, max } = this.scale();
    return (this.config()?.marks ?? [])
      .map((mark) => (typeof mark === "number" ? { value: mark, label: undefined } : mark))
      .filter((mark) => mark.value >= min && mark.value <= max)
      .map((mark) => ({ ...mark, percent: toPercent(mark.value, this.scale()) }));
  });
  protected readonly hasMarkLabel = computed(() => this.marks().some((mark) => mark.label !== undefined));
  protected readonly labelledBy = computed(
    () => this.ariaLabelledBy() ?? (this.label() ? `${this.uid}-label` : undefined),
  );
  protected readonly describedBy = computed(
    () =>
      [this.ariaDescribedBy(), this.validation()?.text ? `${this.uid}-validation` : undefined]
        .filter(Boolean)
        .join(" ") || null,
  );
  protected readonly _rangeStyle = computed(() => {
    const { start, end } = this.range();
    return this.horizontal()
      ? { "inset-inline-start": `${start}%`, "inset-inline-end": `${100 - end}%` }
      : { "inset-block-end": `${start}%`, "inset-block-start": `${100 - end}%` };
  });
  protected readonly _sliderClassName = computed(() =>
    [
      "har-slider",
      ...Utils.GetClassName(
        this.variant(),
        undefined,
        this.validation()?.text ? "red" : this.color(),
        this.border(),
        this.size(),
      ),
      `is-${this.orientation()}`,
      `is-${this.config()?.thumb?.alignment ?? "contain"}`,
      this.isDisabled() ? "is-disabled" : undefined,
      this.readOnly() ? "is-readonly" : undefined,
      this.activeIndex() !== null ? "is-dragging" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );

  // methods
  writeValue(value: T | null | undefined) {
    this.value.set(value ?? undefined);
  }

  /** İlk tutamağa odaklanır. */
  focus() {
    this._thumbs()[0]?.nativeElement.focus();
  }

  protected toPercent(item: number) {
    return toPercent(item, this.scale());
  }

  protected format(item: number): string {
    const { format, locale = "tr" } = this.config() ?? {};
    return format?.(item) ?? new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }).format(item);
  }

  protected getOffset(start: number) {
    return this.horizontal() ? { "inset-inline-start": `${start}%` } : { "inset-block-end": `${start}%` };
  }

  protected getIcon(index: number) {
    const icon = this.config()?.thumb?.icon;
    return typeof icon === "function" ? icon(index) : icon;
  }

  protected getThumbLabel(index: number): string | null {
    if (this.multiple()) return this.getThumbText(index);
    return this.labelledBy() ? null : (this.ariaLabel() ?? this.getThumbText(index));
  }

  protected getThumbLabelledBy(index: number): string | null {
    const labelledBy = this.labelledBy();
    if (!labelledBy) return null;
    return this.multiple() ? `${labelledBy} ${this.uid}-thumb-${index}` : labelledBy;
  }

  private getThumbText(index: number): string {
    const text = this.config()?.texts?.thumb;
    if (typeof text === "function") return text(index);
    if (text) return text;
    if (this.values().length === 1) return this.t("Slider.Value");
    if (this.values().length === 2) return this.t(index === 0 ? "Slider.Minimum" : "Slider.Maximum");
    return this.t("Slider.Thumb", index + 1);
  }

  private toModel(next: number[]) {
    return (this.multiple() ? next : next[0]) as T;
  }

  private change(next: number[]) {
    this.value.set(this.toModel(next));
    this.notify(this.toModel(next));
  }

  private move(from: number[], index: number, target: number, collision: SliderCollision) {
    const scale = this.scale();
    return moveThumb(from, index, target, {
      ...scale,
      gap: Math.max(0, this.config()?.thumb?.minSteps ?? 0) * scale.step,
      collision,
    });
  }

  private isRtl() {
    return this.horizontal() && getComputedStyle(this._rail().nativeElement).direction === "rtl";
  }

  /** İşaretçinin ray üzerindeki yeri (yüzde); ray gizliyse ölçü yoktur. */
  private getPointerPercent(event: PointerEvent): number | undefined {
    const rect = this._rail().nativeElement.getBoundingClientRect();
    if ((this.horizontal() ? rect.width : rect.height) <= 0) return undefined;
    if (!this.horizontal()) return ((rect.bottom - event.clientY) / rect.height) * 100;

    const percent = ((event.clientX - rect.left) / rect.width) * 100;
    return this.isRtl() ? 100 - percent : percent;
  }

  private focusThumb(index: number) {
    this._thumbs()[index]?.nativeElement.focus({ preventScroll: true });
  }

  private dragTo(drag: IDrag, percent: number) {
    const target = fromPercent(percent - drag.offset, this.scale());
    const index = drag.moved ? drag.index : pickStacked(drag.values, drag.index, target);
    const next = this.move(drag.values, index, target, this.config()?.thumb?.collision ?? "none");
    if (isSame(next.values, drag.values)) return;

    // Yer değiştiren ya da yığından seçilen tutamak odağı da alır; klavye aynı tutamaktan devam eder
    if (next.index !== drag.index) {
      this.focusThumb(next.index);
      this.activeIndex.set(next.index);
    }
    drag.index = next.index;
    drag.values = next.values;
    drag.moved = true;
    this.change(next.values);
  }

  protected handlePointerDown(event: PointerEvent) {
    if (event.button !== 0 || this._drag || !this.interactive() || this.values().length === 0) return;

    const percent = this.getPointerPercent(event);
    if (percent === undefined) return;

    const values = this.values();
    const grabbed = this._thumbs().findIndex((thumb) => thumb.nativeElement.contains(event.target as Node));
    const index = grabbed >= 0 ? grabbed : findThumb(values, fromPercent(percent, this.scale()));
    // İşaretçi rayın dışına çıksa da olaylar buraya gelmeye devam eder
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.focusThumb(index);
    this._drag = {
      pointerId: event.pointerId,
      index,
      offset: grabbed >= 0 ? percent - this.toPercent(values[index]) : 0,
      values,
      moved: false,
    };
    this.activeIndex.set(index);
    if (grabbed < 0) this.dragTo(this._drag, percent);
  }

  protected handlePointerMove(event: PointerEvent) {
    // Sürüklerken değer sayısı değişirse ya da slider kapatılırsa başlangıç durumu geçersiz kalır
    if (this._drag?.pointerId !== event.pointerId || !this.interactive()) return;
    if (this._drag.values.length !== this.values().length) return;

    const percent = this.getPointerPercent(event);
    if (percent !== undefined) this.dragTo(this._drag, percent);
  }

  protected handlePointerEnd(event: PointerEvent) {
    const drag = this._drag;
    if (drag?.pointerId !== event.pointerId) return;

    this._drag = null;
    this.activeIndex.set(null);
    if (drag.moved) this.changeEnd.emit(this.toModel(drag.values));
  }

  protected handleKeyDown(event: KeyboardEvent, index: number) {
    if (event.altKey || event.ctrlKey || event.metaKey || this._drag || !this.interactive()) return;

    const values = this.values();
    const target = getKeyTarget(event.key, event.shiftKey, values[index], this.scale(), {
      largeStep: this.config()?.largeStep,
      rtl: this.isRtl(),
    });
    if (target === undefined) return;

    event.preventDefault();
    this.focusedIndex.set(index);
    const next = this.move(values, index, target, "none").values;
    if (isSame(next, values)) return;

    this.change(next);
    this.changeEnd.emit(this.toModel(next));
  }

  protected handleFocus(event: FocusEvent, index: number) {
    // Fareyle gelen odakta değer balonu bırakınca açık kalmasın
    if ((event.currentTarget as HTMLElement).matches(":focus-visible")) this.focusedIndex.set(index);
  }
}
