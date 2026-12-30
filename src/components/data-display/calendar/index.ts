import { ChangeDetectionStrategy, Component, computed, input, model, output } from "@angular/core";
import type IProps from "./IProps";
import type { ICalendarEventClick } from "./IProps";
import "../../../assets/css/components/data-display/calendar/styles.css";
import { HarCalendarHeader } from "./Header";
import { DEFAULT_VIEW, DEFAULT_WEEK_STARTS_ON, getWeekDays, startOfDay } from "./helpers";
import { HarCalendarMonth } from "./views/Month";
import { HarCalendarTimeGrid } from "./views/TimeGrid";
import { HarCalendarYear } from "./views/Year";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ICalendarLocale from "../../../libs/core/application/locales/calendar/ICalendarLocale";
import CalendarEN from "../../../libs/core/application/locales/calendar/en";
import CalendarTR from "../../../libs/core/application/locales/calendar/tr";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import type { View } from "../../../libs/infrastructure/types";

/**
 * @example
 * ```html
 * <har-calendar trackedBy="id" [data]="events" [renderItem]="item" [(view)]="view" />
 * <ng-template #item let-event>{{ event.title }}</ng-template>
 * ```
 */
@Component({
  selector: "har-calendar",
  imports: [HarCalendarHeader, HarCalendarMonth, HarCalendarTimeGrid, HarCalendarYear],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "har-calendar",
    role: "region",
    "[attr.aria-label]": "t('Calendar.Label')",
    "[style.height]": "STYLE.ToLength(height())",
  },
  template: `
    <div
      harCalendarHeader
      [date]="currentDate()"
      [view]="view()"
      [config]="config()"
      [t]="t"
      (dateChange)="currentDate.set($event)"
      (viewChange)="view.set($event)"
    ></div>

    @switch (view()) {
      @case ("Month") {
        <div
          harCalendarMonth
          [trackedBy]="trackedBy()"
          [data]="data()"
          [renderItem]="renderItem()"
          [date]="currentDate()"
          [config]="config()"
          [t]="t"
          (openDay)="handleOpen($event, 'Day')"
          (eventClick)="eventClick.emit($event)"
        ></div>
      }
      @case ("Year") {
        <div
          harCalendarYear
          [data]="data()"
          [date]="currentDate()"
          [config]="config()"
          (openMonth)="handleOpen($event, 'Month')"
          (openDay)="handleOpen($event, 'Day')"
        ></div>
      }
      @case ("Day") {
        <div
          harCalendarTimeGrid
          [trackedBy]="trackedBy()"
          [data]="data()"
          [renderItem]="renderItem()"
          [days]="day()"
          [config]="config()"
          (eventClick)="eventClick.emit($event)"
        ></div>
      }
      @default {
        <div
          harCalendarTimeGrid
          [trackedBy]="trackedBy()"
          [data]="data()"
          [renderItem]="renderItem()"
          [days]="week()"
          [config]="config()"
          (eventClick)="eventClick.emit($event)"
        ></div>
      }
    }
  `,
})
export class HarCalendar<T extends object> {
  readonly trackedBy = input.required<IProps<T>["trackedBy"]>();
  readonly data = input.required<IProps<T>["data"]>();
  readonly renderItem = input<IProps<T>["renderItem"]>();
  readonly currentDate = model(new Date());
  readonly view = model<View>(DEFAULT_VIEW);
  readonly height = input<IProps<T>["height"]>();
  readonly config = input<IProps<T>["config"]>();
  readonly eventClick = output<ICalendarEventClick<T>>();

  // hooks
  protected readonly t = useTranslation<ICalendarLocale>(() => String(this.config()?.locale ?? "tr"), {
    tr: CalendarTR,
    en: CalendarEN,
  }).t;

  // variables
  protected readonly STYLE = STYLE;
  protected readonly day = computed(() => [startOfDay(this.currentDate())]);
  protected readonly week = computed(() =>
    getWeekDays(this.currentDate(), this.config()?.weekStartsOn ?? DEFAULT_WEEK_STARTS_ON),
  );

  // methods
  protected handleOpen(date: Date, view: View) {
    this.currentDate.set(date);
    this.view.set(view);
  }
}
