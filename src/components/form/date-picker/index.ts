import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import type { DateRangeValue } from "./IProps";
import "../../../assets/css/components/form/date-picker/styles.css";
import DATE from "./DATE";
import {
  NATIVE_DATE_PICKER_QUERY,
  clampCalendarPosition,
  clampMoment,
  dayTimestamp,
  emptyMoment,
  formatMoment,
  getEndTimeMinConstraint,
  isDayBefore,
  isIncompleteYear,
  parseMoment,
  shortcutRange,
  shouldDisableEndHour,
  shouldDisableEndMinute,
  shouldUseNativeDatePicker,
  toCalendarDay,
  toLocalValue,
  toMoment,
} from "./helpers";
import type { Moment, MomentMode, Shortcut } from "./helpers";
import { HarButton } from "../button";
import { HarInput } from "../input/Input";
import { HarInputIcon } from "../input/parts";
import { HarAlert } from "../../feedback/alert";
import { HarTooltip } from "../../feedback/tooltip";
import { HarIcon } from "../../icons";
import { HarFlex } from "../../layout/grid-system";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import type IDatePickerLocale from "../../../libs/core/application/locales/date-picker/IDatePickerLocale";
import DatePickerEN from "../../../libs/core/application/locales/date-picker/en";
import DatePickerTR from "../../../libs/core/application/locales/date-picker/tr";
import Utils from "../../../libs/infrastructure/shared/Utils";

type Field = "start" | "end";

// Açılır panel ile input arasındaki boşluk (px): --space-4.
const POPUP_GAP = 4;
// Saat listelerinin üst fade yüksekliği (px): --space-24. Seçili saat bu alanın altına kaydırılır.
const CLOCK_FADE = 24;

const WEEKDAYS = [
  "DatePicker.Mon",
  "DatePicker.Tue",
  "DatePicker.Wed",
  "DatePicker.Thu",
  "DatePicker.Fri",
  "DatePicker.Sat",
  "DatePicker.Sun",
] as const;

const MONTHS = [
  "DatePicker.January",
  "DatePicker.February",
  "DatePicker.March",
  "DatePicker.April",
  "DatePicker.May",
  "DatePicker.June",
  "DatePicker.July",
  "DatePicker.August",
  "DatePicker.September",
  "DatePicker.October",
  "DatePicker.November",
  "DatePicker.December",
] as const;

// `range` olanlar yalnızca aralık seçiminde gösterilir
const SHORTCUTS: { key: Shortcut; label: keyof IDatePickerLocale; range?: boolean }[] = [
  { key: "today", label: "DatePicker.Shortcuts.Today" },
  { key: "yesterday", label: "DatePicker.Shortcuts.Yesterday" },
  { key: "last7days", label: "DatePicker.Shortcuts.Last7Days", range: true },
  { key: "last30days", label: "DatePicker.Shortcuts.Last30Days", range: true },
  { key: "thisWeek", label: "DatePicker.Shortcuts.ThisWeek", range: true },
  { key: "thisMonth", label: "DatePicker.Shortcuts.ThisMonth", range: true },
  { key: "lastMonth", label: "DatePicker.Shortcuts.LastMonth", range: true },
  { key: "thisYear", label: "DatePicker.Shortcuts.ThisYear", range: true },
];

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

const pad = (value: number) => String(value).padStart(2, "0");

@Component({
  selector: "har-date-picker",
  imports: [
    HarAlert,
    HarButton,
    HarFlex,
    HarIcon,
    HarInput,
    HarInputIcon,
    HarPortal,
    HarTooltip,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarDatePicker), multi: true }],
  host: {
    class: "har-date-picker",
    "[class.invalid]": "!!validation()?.text",
    "[class.native-picker]": "native()",
    // Bu nitelikler kök yerine alana gider
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
    "[attr.min]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    @if (hasFloatingLabel()) {
      <label #floating>{{ validation() ? "* " : "" }}{{ placeholder() }}</label>
    }

    <div class="container" [style.clip-path]="_clipPath()">
      @if (multiple()) {
        <div
          [class]="_inputsFieldClassName()"
          [attr.id]="id()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-labelledby]="ariaLabelledBy()"
          [attr.aria-describedby]="ariaDescribedBy()"
          [attr.role]="ariaLabel() || ariaLabelledBy() ? 'group' : null"
        >
          <har-flex [flexDirection]="direction() ?? 'row'" alignItems="center" width="100%" gap="var(--space-8)">
            <ng-container
              [ngTemplateOutlet]="nativeField"
              [ngTemplateOutletContext]="{ $implicit: begin, raw: values().start }"
            />
            @if (direction() === "row") {
              <svg harIcon="ArrowRight" [size]="16"></svg>
            }
            <ng-container
              [ngTemplateOutlet]="nativeField"
              [ngTemplateOutletContext]="{ $implicit: finish, raw: values().end }"
            />
          </har-flex>
        </div>
      } @else {
        <ng-container
          [ngTemplateOutlet]="nativeField"
          [ngTemplateOutletContext]="{ $implicit: single, raw: values().start }"
        />
      }
    </div>

    @if (validation()?.text) {
      <div class="har-validation-text">{{ validation()?.text }}</div>
    }

    <!-- Dokunmatik cihazda tarayıcının kendi alanı kısa biçimli metnin altında durur -->
    <ng-template #nativeField let-field let-raw="raw">
      @if (native()) {
        <div class="native-field">
          @let display = toDisplay(raw);
          <span class="native-display" [class.placeholder]="!display">{{ display || displayPlaceholder() }}</span>
          <ng-container [ngTemplateOutlet]="field" />
        </div>
      } @else {
        <ng-container [ngTemplateOutlet]="field" />
      }
    </ng-template>

    <ng-template #single>
      <har-input
        #start
        autocomplete="off"
        [type]="inputType()"
        [variant]="variant()"
        [color]="validation()?.text ? 'red' : color()"
        [border]="border()"
        [size]="size()"
        [width]="width()"
        [label]="label()"
        [required]="required()"
        [placeholder]="placeholder()"
        [disabled]="isDisabled()"
        [readOnly]="readOnly()"
        [id]="id()"
        [name]="name()"
        [aria-label]="ariaLabel()"
        [aria-labelledby]="ariaLabelledBy()"
        [aria-describedby]="ariaDescribedBy()"
        [attributes]="singleAttributes()"
        [value]="getInputValue('start')"
        (valueChange)="handleType($event, 'start')"
        (keydown)="handleInputKeyDown($event)"
        (click)="handleInputClick($event, 'start')"
        (focusout)="draft.set(null)"
      >
        <!-- İkon dekoratiftir; paneli alanın kendisi açar -->
        <har-input-icon position="end" aria-hidden="true">
          <svg [harIcon]="mode().isOnlyClock ? 'Clock' : 'Calendar'" [size]="20"></svg>
        </har-input-icon>
      </har-input>
    </ng-template>

    <ng-template #begin>
      <har-input
        #start
        variant="borderless"
        autocomplete="off"
        [type]="inputType()"
        [color]="color()"
        [size]="size()"
        [disabled]="isDisabled()"
        [readOnly]="readOnly()"
        [name]="name()"
        [attributes]="{ style: 'padding: 0' }"
        [value]="getInputValue('start')"
        (valueChange)="handleType($event, 'start')"
        (keydown)="handleInputKeyDown($event)"
        (click)="handleInputClick($event, 'start')"
        (focusout)="draft.set(null)"
      />
    </ng-template>

    <ng-template #finish>
      <har-input
        #end
        variant="borderless"
        autocomplete="off"
        [type]="inputType()"
        [color]="color()"
        [size]="size()"
        [disabled]="isDisabled()"
        [readOnly]="readOnly()"
        [name]="name()"
        [attributes]="{ style: 'padding: 0', min: toInputValue(values().start) }"
        [value]="getInputValue('end')"
        (valueChange)="handleType($event, 'end')"
        (keydown)="handleInputKeyDown($event)"
        (click)="handleInputClick($event, 'end')"
        (focusout)="draft.set(null)"
      />
    </ng-template>

    <ng-template #okay>
      <button harButton size="sm" (click)="commit()">{{ t("DatePicker.Button.Okay") }}</button>
    </ng-template>
    <ng-template #trashIcon><svg harIcon="Trash-Fill" fill="currentColor" [size]="14"></svg></ng-template>
    <ng-template #clockIcon><svg harIcon="Clock" [size]="14"></svg></ng-template>
    <ng-template #checkIcon><svg harIcon="CheckAll" fill="currentColor" [size]="14"></svg></ng-template>

    <div *harPortal="open() && !native()" #calendar class="har-date-calendar" [class.only-clock]="mode().isOnlyClock">
      @if (!mode().isOnlyClock) {
        @if (config()?.isShortcutButtons !== false) {
          <div class="shortcut-buttons">
            <har-flex flexDirection="column" justifyContent="space-between" alignItems="flex-start">
              @for (shortcut of shortcuts(); track shortcut.key) {
                <button harButton variant="borderless" color="gray" (click)="applyShortcut(shortcut.key)"
                  >{{ t(shortcut.label) }}</button
                >
              }
            </har-flex>
          </div>
        }

        <div #calendarHeader class="header">
          <div class="select-field">
            <div class="prev">
              <button type="button" [attr.aria-label]="t('DatePicker.PrevYear')" (click)="moveView(-12)">
                <svg harIcon="CaretDoubleLeft" [size]="16" fill="currentColor"></svg>
              </button>
              <button type="button" [attr.aria-label]="t('DatePicker.PrevMonth')" (click)="moveView(-1)">
                <svg harIcon="CaretLeft" [size]="16" fill="currentColor"></svg>
              </button>
            </div>

            <div class="selects" aria-live="polite">
              <div>
                <span>{{ t(MONTHS[view().month]) }}</span>
              </div>
              <div>
                <span>{{ view().year }}</span>
              </div>
            </div>

            <div class="next">
              <button type="button" [attr.aria-label]="t('DatePicker.NextMonth')" (click)="moveView(1)">
                <svg harIcon="CaretRight" [size]="16" fill="currentColor"></svg>
              </button>
              <button type="button" [attr.aria-label]="t('DatePicker.NextYear')" (click)="moveView(12)">
                <svg harIcon="CaretDoubleRight" [size]="16" fill="currentColor"></svg>
              </button>
            </div>
          </div>
        </div>

        <div class="content">
          @if (unreadable()) {
            <har-alert status="warning">{{ t("DatePicker.Alert.1.Text") }}</har-alert>
          } @else {
            <div class="calendar">
              <div class="weekdays">
                @for (weekday of WEEKDAYS; track weekday) {
                  <span>{{ t(weekday) }}</span>
                }
              </div>
              <div class="days">
                @for (cell of cells(); track cell.key) {
                  @if (cell.day === null) {
                    <span class="empty-day"></span>
                  } @else {
                    <button
                      type="button"
                      [class]="cell.className"
                      [disabled]="cell.disabled"
                      [attr.aria-pressed]="cell.selected"
                      [attr.aria-current]="cell.today ? 'date' : null"
                      (click)="handleDay(cell.day)"
                    >
                      <span>{{ cell.day }}</span>
                    </button>
                  }
                }
              </div>
            </div>
          }
        </div>

        @if (config()?.isFooterButton !== false) {
          <div #calendarFooter class="footer">
            <har-flex flexDirection="row" alignItems="center">
              <button harButton variant="borderless" color="red" size="sm" (click)="handleClear()"
                >{{ t("DatePicker.Button.Clear") }}</button
              >
            </har-flex>
            <div>
              @if (!mode().isClock) {
                <ng-container [ngTemplateOutlet]="okay" />
              }
            </div>
          </div>
        }
      }

      @if (mode().isClock) {
        @let moment = activeMoment()();
        <div #clock class="clock">
          <div #clockHeader class="header">{{ pad(moment.hours) }} : {{ pad(moment.minutes) }}</div>

          <div class="content">
            <ul #hoursList>
              @for (hour of HOURS; track hour) {
                @let passive = isHourDisabled(hour);
                <li
                  [class.selection-time]="hour === moment.hours"
                  [class.disabled-time]="passive"
                  [attr.aria-disabled]="passive || null"
                  (click)="passive || handleTime({ hours: hour })"
                >
                  <span><span>{{ pad(hour) }}</span></span>
                </li>
              }
            </ul>
            <ul #minutesList>
              @for (minute of minutes(); track minute) {
                @let passive = isMinuteDisabled(minute, moment.hours);
                <li
                  [class.selection-time]="minute === moment.minutes"
                  [class.disabled-time]="passive"
                  [attr.aria-disabled]="passive || null"
                  (click)="passive || handleTime({ minutes: minute })"
                >
                  <span><span>{{ pad(minute) }}</span></span>
                </li>
              }
            </ul>
          </div>

          <div #clockFooter class="footer">
            @if (mode().isOnlyClock && config()?.isFooterButton !== false) {
              <har-flex flexDirection="row" alignItems="center" justifyContent="space-between" gap="var(--space-4)">
                <har-tooltip [text]="t('DatePicker.Button.Clear')">
                  <button
                    harButton
                    variant="borderless"
                    color="red"
                    shape="square"
                    size="sm"
                    [icon]="{ element: trashIcon }"
                    [attr.aria-label]="t('DatePicker.Button.Clear')"
                    (click)="handleClear()"
                  ></button>
                </har-tooltip>
                <har-tooltip [text]="t('DatePicker.Button.Now')">
                  <button
                    harButton
                    variant="borderless"
                    shape="square"
                    size="sm"
                    [icon]="{ element: clockIcon }"
                    [attr.aria-label]="t('DatePicker.Button.Now')"
                    (click)="handleNow()"
                  ></button>
                </har-tooltip>
                <har-tooltip [text]="t('DatePicker.Button.Okay')">
                  <button
                    harButton
                    variant="borderless"
                    color="green"
                    shape="square"
                    size="sm"
                    [icon]="{ element: checkIcon }"
                    [attr.aria-label]="t('DatePicker.Button.Okay')"
                    (click)="commit()"
                  ></button>
                </har-tooltip>
              </har-flex>
            } @else {
              <ng-container [ngTemplateOutlet]="okay" />
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class HarDatePicker<T extends string | DateRangeValue = string | DateRangeValue> extends HarControl<T> {
  /** Tek seçimde ISO metni (`isOnlyClock` ile "HH:mm"), `multiple` ile başlangıç ve bitiş. */
  readonly value = model<T>();
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly direction = input<IProps["direction"]>();
  readonly min = input<IProps["min"]>();
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("gray");
  readonly border = input<IProps["border"]>({ radius: "4" });
  readonly size = input<IProps["size"]>("md");
  readonly width = input<IProps["width"]>();
  readonly label = input<IProps["label"]>();
  readonly placeholder = input<IProps["placeholder"]>();
  readonly required = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly validation = input<IProps["validation"]>();
  readonly attributes = input<IProps["attributes"]>();
  readonly config = input<IProps["config"]>();
  readonly id = input<string>();
  readonly name = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  // refs
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _start = viewChild<HarInput>("start");
  private readonly _end = viewChild<HarInput>("end");
  private readonly _floating = viewChild<ElementRef<HTMLElement>>("floating");
  private readonly _calendar = viewChild<ElementRef<HTMLElement>>("calendar");
  private readonly _calendarHeader = viewChild<ElementRef<HTMLElement>>("calendarHeader");
  private readonly _calendarFooter = viewChild<ElementRef<HTMLElement>>("calendarFooter");
  private readonly _clock = viewChild<ElementRef<HTMLElement>>("clock");
  private readonly _clockHeader = viewChild<ElementRef<HTMLElement>>("clockHeader");
  private readonly _clockFooter = viewChild<ElementRef<HTMLElement>>("clockFooter");
  private readonly _hoursList = viewChild<ElementRef<HTMLElement>>("hoursList");
  private readonly _minutesList = viewChild<ElementRef<HTMLElement>>("minutesList");

  // states
  protected readonly open = signal(false);
  /** Sunucuda bilinemez; ilk çizimden sonra tarayıcıya göre belirlenir. */
  protected readonly native = signal(false);
  private readonly start = signal<Moment>(emptyMoment());
  private readonly end = signal<Moment>(emptyMoment());
  /** Elle yazılırken yılı henüz tamamlanmamış değer. */
  protected readonly draft = signal<{ field: Field; value: string } | null>(null);
  private readonly activeField = signal<Field>("start");
  /** Takvimin gösterdiği yıl ve ay; seçimden bağımsız gezinir. */
  protected readonly view = signal({ year: this.start().year, month: this.start().month });
  private readonly placeholderWidth = signal(0);

  // hooks
  protected readonly t = useTranslation<IDatePickerLocale>(() => this.config()?.locale, {
    tr: DatePickerTR,
    en: DatePickerEN,
  }).t;

  // variables
  protected readonly HOURS = HOURS;
  protected readonly MONTHS = MONTHS;
  protected readonly WEEKDAYS = WEEKDAYS;
  protected readonly pad = pad;
  protected readonly mode = computed<MomentMode>(() => {
    const { isClock, isOnlyClock } = this.config() ?? {};
    return { isOnlyClock: Boolean(isOnlyClock), isClock: Boolean(isClock || isOnlyClock) };
  });
  protected readonly values = computed<DateRangeValue>(() => {
    const value: string | DateRangeValue | undefined = this.value();
    return typeof value === "object" && value !== null
      ? { start: value.start ?? "", end: value.end ?? "" }
      : { start: value ?? "", end: "" };
  });
  protected readonly shortcuts = computed(() => SHORTCUTS.filter(({ range }) => this.multiple() || !range));
  protected readonly minutes = computed(() => {
    const step = this.config()?.step?.minutes || 1;
    return Array.from({ length: Math.ceil(60 / step) }, (_, index) => index * step);
  });
  private readonly endActive = computed(() => this.multiple() && this.activeField() === "end");
  protected readonly activeMoment = computed(() => (this.endActive() ? this.end : this.start));
  private readonly minMoment = computed(() => (this.multiple() ? null : parseMoment(this.min(), this.mode())));
  protected readonly inputType = computed(() => {
    const { isClock, isOnlyClock } = this.mode();
    return isOnlyClock ? "time" : isClock ? "datetime-local" : "date";
  });
  protected readonly singleAttributes = computed(() => ({
    min: this.toInputValue(this.min() ?? ""),
    ...this.attributes(),
  }));
  /** Bitiş alanı başlangıçtan, tekli alan `min` değerinden öncesini seçtirmez. */
  private readonly lowerBound = computed(() =>
    this.multiple() ? (this.endActive() ? this.start() : null) : this.minMoment(),
  );
  private readonly timeBound = computed(() => {
    const bound = this.lowerBound();
    if (!bound) return null;
    return getEndTimeMinConstraint({
      isOnlyClock: this.mode().isOnlyClock,
      startDay: toCalendarDay(bound),
      endDay: toCalendarDay(this.activeMoment()()),
      startTime: bound,
    });
  });
  protected readonly unreadable = computed(
    () => Boolean(this.values().start) && parseMoment(this.values().start, this.mode()) === null,
  );
  protected readonly displayPlaceholder = computed(() =>
    DATE.DisplayPlaceholder(this.mode().isClock, this.mode().isOnlyClock),
  );
  /** Takvimin günleri; ayın dışındaki hücrelerin `day` değeri boştur. */
  protected readonly cells = computed(() => {
    const { year, month } = this.view();
    const now = new Date();
    const bound = this.lowerBound();
    const minDay = bound ? toCalendarDay(bound) : null;
    const count = new Date(year, month + 1, 0).getDate();
    const leading = (new Date(year, month, 1).getDay() + 6) % 7;
    const trailing = (7 - ((leading + count) % 7)) % 7;
    const getEmpty = (name: string, length: number) =>
      Array.from({ length }, (_, index) => ({
        key: `${name}-${index}`,
        day: null,
        className: "",
        disabled: false,
        selected: false,
        today: false,
      }));

    return [
      ...getEmpty("prev", leading),
      ...Array.from({ length: count }, (_, index) => {
        const day = index + 1;
        const disabled = minDay !== null && isDayBefore({ year, month, day }, minDay);
        const today = year === now.getFullYear() && month === now.getMonth() && day === now.getDate();
        const classNames = disabled ? ["disabled-day"] : this.getDayClassName(day);
        const selected = classNames.includes("selection-day");
        if (today) classNames.push("today-day");

        return { key: `current-${day}`, day, className: classNames.join(" "), disabled, selected, today };
      }),
      ...getEmpty("next", trailing),
    ];
  });
  /** Tekli seçimde `label` alanın üstünde durur; placeholder da yüzen etiket olursa iki yazı üst üste biner. */
  protected readonly hasFloatingLabel = computed(
    () => Boolean(this.placeholder()) && (this.multiple() || !this.label()),
  );
  /** Etiketin çerçevede açtığı boşluk, etiketin genişliği kadardır. */
  protected readonly _clipPath = computed(() => {
    if (!this.hasFloatingLabel() || this.placeholderWidth() <= 0) return null;
    const clip = `calc(${this.placeholderWidth()}px + 7px)`;
    return `polygon(-15px 0, 10px -5px, 10px 5px, ${clip} 5px, ${clip} -5px, 100% -70px, calc(100% + 5px) calc(100% + 5px), -5px calc(100% + 5px))`;
  });
  protected readonly _inputsFieldClassName = computed(() =>
    [
      "inputs-field",
      ...Utils.GetClassName(
        this.variant(),
        undefined,
        this.validation()?.text ? "red" : this.isDisabled() ? "gray" : this.color(),
        this.border(),
        this.size(),
      ),
      this.isDisabled() ? "disabled" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );

  constructor() {
    super();

    // effects
    useValidationScroll(() => this._host, this.validation);

    effect(() => {
      this.values();
      this.mode();
      untracked(() => this.syncSelection());
    });

    // Değer `min` sınırının altında kalırsa sınıra çekilir ve dışarı bildirilir
    afterRenderEffect(() => {
      const current = parseMoment(this.values().start, this.mode());
      const min = this.minMoment();
      if (this.multiple() || !min || !current) return;

      const clamped = clampMoment(current, min, this.mode());
      if (clamped === current) return;
      untracked(() => {
        this.start.set(clamped);
        this.change();
      });
    });

    // Panel açılınca ve alan değişince takvim o alanın ayını gösterir; bitiş seçilmemişse başlangıçta kalır
    effect(() => {
      this.open();
      const isEnd = this.endActive();
      untracked(() => {
        const isEndEmpty = isEnd && this.end().day === null && this.start().day !== null;
        this.showMonthOf(isEndEmpty ? this.start() : this.activeMoment()());
      });
    });

    afterRenderEffect(() => {
      if (!this._calendar()) return;
      this.activeField();
      this.view();
      this.start();
      this.end();
      this.handleHeight();
      this.scrollToSelectedTime();
    });

    // Saat ya da gün seçmek panelin boyutunu değiştirmez; yalnız ay ve alan değişince yeniden yerleşir
    afterRenderEffect(() => {
      if (!this._calendar()) return;
      this.activeField();
      this.view();
      untracked(this.handlePosition);
    });

    afterRenderEffect((onCleanup) => {
      if (!this._calendar()) return;

      document.addEventListener("click", this.handleClickOutside);
      document.addEventListener("keydown", this.handleKeys, true);
      window.addEventListener("resize", this.handlePosition);
      onCleanup(() => {
        document.removeEventListener("click", this.handleClickOutside);
        document.removeEventListener("keydown", this.handleKeys, true);
        window.removeEventListener("resize", this.handlePosition);
      });
    });

    // Dar ekranda ve dokunmatik cihazda tarayıcının kendi tarih seçicisi kullanılır
    afterRenderEffect((onCleanup) => {
      const media = window.matchMedia(NATIVE_DATE_PICKER_QUERY);
      const syncNative = () => {
        const isNative = shouldUseNativeDatePicker(navigator.userAgent, media.matches);
        this.native.set(isNative);
        if (isNative) this.open.set(false);
      };
      media.addEventListener("change", syncNative);
      syncNative();
      onCleanup(() => media.removeEventListener("change", syncNative));
    });

    afterRenderEffect(() => {
      this.placeholder();
      this.validation();
      this.placeholderWidth.set(this._floating()?.nativeElement.getBoundingClientRect().width ?? 0);
    });
  }

  // methods
  writeValue(value: T | null | undefined) {
    this.value.set(value ?? undefined);
  }

  focus() {
    this._start()?.focus();
  }

  private emit(value: string | DateRangeValue) {
    this.value.set(value as T);
    this.notify(value as T);
  }

  private change() {
    const start = formatMoment(this.start(), this.mode());
    this.emit(this.multiple() ? { start, end: formatMoment(this.end(), this.mode()) } : start);
  }

  private clampSelection() {
    if (this.multiple()) this.end.set(clampMoment(this.end(), this.start(), this.mode()));
    else this.start.set(clampMoment(this.start(), this.minMoment(), this.mode()));
  }

  private showMonthOf({ year, month }: Moment) {
    const current = this.view();
    if (current.year !== year || current.month !== month) this.view.set({ year, month });
  }

  protected moveView(months: number) {
    const date = new Date(this.view().year, this.view().month + months, 1);
    this.view.set({ year: date.getFullYear(), month: date.getMonth() });
  }

  protected commit(isClosing = true) {
    if (!this.multiple() && !this.mode().isOnlyClock && this.start().day === null) return;

    this.clampSelection();
    this.change();
    if (isClosing) this.open.set(false);
  }

  // Seçim dışarıdaki değerle farklıysa ona döner; aynıysa gün seçilmeden ayarlanan saat korunur
  private syncSelection() {
    (["start", "end"] as const).forEach((field) => {
      const value = this.values()[field];
      if (value === formatMoment(this[field](), this.mode())) return;
      this[field].set(parseMoment(value, this.mode()) ?? emptyMoment());
    });
  }

  private closeCalendar() {
    this.open.set(false);
    this.syncSelection();
  }

  private openCalendar() {
    if (this.native() || this.isDisabled() || this.readOnly()) return;
    this.open.set(true);
  }

  protected applyShortcut(shortcut: Shortcut) {
    const range = shortcutRange(shortcut);

    this.start.set(toMoment(range.start));
    if (this.multiple()) this.end.set(toMoment(range.end));
    else this.clampSelection();

    this.showMonthOf(this.start());
    this.change();
  }

  protected handleNow() {
    this.activeMoment().set(toMoment(new Date()));
    this.commit();
  }

  protected handleClear() {
    this.start.set(emptyMoment());
    this.end.set(emptyMoment());
    this.showMonthOf(this.start());
    this.activeField.set("start");
    this.open.set(false);
    this.emit(this.multiple() ? { start: "", end: "" } : "");
  }

  protected handleDay(day: number) {
    this.activeMoment().update((moment) => ({ ...moment, ...this.view(), day }));

    // Aralıkta başlangıçtan sonra bitişe geçilir; saat de seçilecekse panel açık kalır
    if (this.endActive()) {
      this.commit(!this.mode().isClock);
      return;
    }
    this.commit(false);
    if (this.multiple()) this.activeField.set("end");
  }

  protected handleTime(time: Partial<Moment>) {
    this.activeMoment().update((moment) => ({ ...moment, ...time }));
    this.commit(false);
  }

  protected handleType(value: string, field: Field) {
    if (this.isDisabled()) return;
    if (this.multiple()) this.activeField.set(field);
    this.openCalendar();
    if (!value) return;

    // Tarayıcı yılın her hanesinde ara değer üretir (0002, 0020, 0202, 2025). Date.UTC 0-99 arasını
    // 1900'lere kaydırdığından yarım yıl dışarı bildirilmez, taslak olarak input'ta tutulur.
    if (!this.mode().isOnlyClock && isIncompleteYear(value)) {
      this.draft.set({ field, value });
      return;
    }
    this.draft.set(null);

    const parsed = parseMoment(value, this.mode());
    if (!parsed) return;

    // Yalnız tarih yazılan alanda daha önce seçilmiş saat korunur
    const { hours, minutes } = this[field]();
    this[field].set(this.mode().isClock ? parsed : { ...parsed, hours, minutes });
    this.clampSelection();
    this.showMonthOf(this[field]());
    this.change();
  }

  protected handleInputClick(event: MouseEvent, field: Field) {
    // Etikete ya da ikona basmak paneli açmaz; yalnız alanın kendi tıklaması sayılır
    if (!(event.target instanceof HTMLInputElement)) return;
    if (this.multiple()) this.activeField.set(field);
    if (this.native()) return;

    event.preventDefault();
    this.openCalendar();
  }

  protected handleInputKeyDown(event: KeyboardEvent) {
    if (event.code === "Space") event.preventDefault();
    else if (event.code === "Enter" && !this.draft() && !this.readOnly()) this.commit();
  }

  private readonly handleClickOutside = (event: MouseEvent) => {
    const inside = [this._calendar()?.nativeElement, this._start()?.inputElement, this._end()?.inputElement];
    if (event.composedPath().some((target) => inside.includes(target as HTMLElement))) return;
    this.closeCalendar();
  };

  private readonly handleKeys = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    // Modal içindeyse Escape yalnız takvimi kapatır
    event.stopPropagation();
    this.closeCalendar();
  };

  private readonly handlePosition = () => {
    const calendar = this._calendar()?.nativeElement;
    const element = (this.endActive() ? this._end() : this._start())?.inputElement;
    if (!calendar || !element) return;

    const inputRect = element.getBoundingClientRect();
    const calendarRect = calendar.getBoundingClientRect();

    // Sol: hızlı seçimler, sağ: saat (yalnız saat modunda yan panel yok)
    const shortcutRect = calendar.querySelector(".shortcut-buttons")?.getBoundingClientRect();
    const clockRect = this.mode().isOnlyClock ? undefined : this._clock()?.nativeElement.getBoundingClientRect();
    const leftOverhang = shortcutRect ? Math.max(0, calendarRect.left - shortcutRect.left) : 0;
    const rightOverhang = clockRect ? Math.max(0, clockRect.right - calendarRect.right) : 0;

    // Sol yarıda hızlı seçimlerin solu, sağ yarıda saatin (yoksa takvimin) sağı input'a hizalanır
    const left =
      inputRect.left > window.innerWidth / 2
        ? inputRect.right - calendarRect.width - rightOverhang
        : inputRect.left + leftOverhang;
    const top =
      inputRect.top > window.innerHeight / 2
        ? inputRect.top - calendarRect.height - POPUP_GAP
        : inputRect.bottom + POPUP_GAP;

    const clamped = clampCalendarPosition(
      left - leftOverhang + window.scrollX,
      top + window.scrollY,
      calendarRect.width + leftOverhang + rightOverhang,
      calendarRect.height,
      window.innerWidth,
      window.innerHeight,
      window.scrollX,
      window.scrollY,
    );

    Object.assign(calendar.style, {
      visibility: "visible",
      opacity: "1",
      translate: "0 0",
      top: `${clamped.top}px`,
      left: `${clamped.left + leftOverhang}px`,
    });
  };

  // Saat panelinin üst, alt ve toplam yüksekliği yanındaki takvimle eşitlenir
  private handleHeight() {
    const calendar = this._calendar()?.nativeElement;
    const clock = this._clock()?.nativeElement;
    if (this.mode().isOnlyClock || !calendar || !clock) return;

    clock.style.maxHeight = `${calendar.getBoundingClientRect().height}px`;
    [
      [this._calendarHeader(), this._clockHeader()],
      [this._calendarFooter(), this._clockFooter()],
    ].forEach(([source, target]) => {
      if (!source || !target) return;
      target.nativeElement.style.minHeight = `${source.nativeElement.getBoundingClientRect().height}px`;
    });
  }

  private scrollToSelectedTime() {
    [this._hoursList(), this._minutesList()].forEach((ref) => {
      const list = ref?.nativeElement;
      const item = list?.querySelector<HTMLLIElement>(".selection-time");
      if (list && item) list.scrollTo({ top: item.offsetTop - list.offsetTop - CLOCK_FADE, behavior: "smooth" });
    });
  }

  private getDayClassName(day: number): string[] {
    const cell = dayTimestamp({ ...this.view(), day });
    const startDay = toCalendarDay(this.start());
    const endDay = this.multiple() ? toCalendarDay(this.end()) : null;
    const from = startDay ? dayTimestamp(startDay) : null;
    const to = endDay ? dayTimestamp(endDay) : null;

    if (cell === from || cell === to) {
      // Aralık varsa seçili günün yarısı bağlantı yüzeyidir
      if (from === null || to === null || from === to) return ["selection-day"];
      return ["selection-day", cell === Math.min(from, to) ? "range-start" : "range-end"];
    }
    if (from !== null && to !== null && cell > Math.min(from, to) && cell < Math.max(from, to)) return ["in-range-day"];
    return [];
  }

  protected isHourDisabled(hour: number) {
    return shouldDisableEndHour(hour, this.timeBound());
  }

  protected isMinuteDisabled(minute: number, hours: number) {
    return shouldDisableEndMinute(minute, hours, this.timeBound());
  }

  protected toInputValue(value: string): string | undefined {
    if (!value) return undefined;
    return DATE.ParseValue(toLocalValue(value, this.mode()), this.mode().isClock, this.mode().isOnlyClock);
  }

  protected getInputValue(field: Field): string {
    const draft = this.draft();
    return draft?.field === field ? draft.value : (this.toInputValue(this.values()[field]) ?? "");
  }

  protected toDisplay(raw: string): string {
    return DATE.FormatDisplay(toLocalValue(raw, this.mode()), this.mode().isClock, this.mode().isOnlyClock);
  }
}
