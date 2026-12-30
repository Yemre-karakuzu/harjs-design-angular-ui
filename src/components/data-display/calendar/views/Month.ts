import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  computed,
  input,
  output,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "../IProps";
import type { CalendarEvent, ICalendarEventClick } from "../IProps";
import { HarCalendarTooltip } from "../HoverTooltip";
import {
  DAYS_IN_WEEK,
  DEFAULT_WEEK_STARTS_ON,
  endOfDay,
  eventsInRange,
  getMonthGrid,
  getWeekDays,
  isSameDay,
  isSameMonth,
  startOfDay,
} from "../helpers";
import { HarPortal } from "../../../../libs/core/application/hooks/HarPortal";
import type ICalendarLocale from "../../../../libs/core/application/locales/calendar/ICalendarLocale";
import CONTENT from "../../../../libs/infrastructure/shared/CONTENT";

const MAX_VISIBLE_EVENTS = 3;

@Component({
  selector: "div[harCalendarMonth]",
  imports: [HarCalendarTooltip, HarPortal, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-calendar-month-view", role: "grid" },
  template: `
    <ng-template #event let-item let-index="index">
      @let info = { index };
      @let content = CONTENT.Render(renderItem(), item, info);
      <ng-container
        [ngTemplateOutlet]="CONTENT.Template(content)"
        [ngTemplateOutletContext]="CONTENT.Scope(item, info)"
      />{{ CONTENT.Text(content) }}
    </ng-template>

    <div class="weekdays" role="row">
      @for (day of weekdays(); track day.getTime()) {
        <span role="columnheader">{{ toWeekday(day) }}</span>
      }
    </div>

    <div class="days">
      @for (week of weeks(); track $index) {
        <div class="week" role="row">
          @for (cell of week; track cell.day.getTime()) {
            <div
              class="day"
              [class.is-outside]="cell.outside"
              [class.is-today]="isToday(cell.day)"
              role="gridcell"
              [attr.aria-current]="isToday(cell.day) ? 'date' : null"
              (click)="openDay.emit(cell.start)"
            >
              <span class="date">{{ cell.day.getDate() }}</span>
              <div class="events">
                @for (entry of cell.visible; track entry.key) {
                  <button
                    type="button"
                    class="event"
                    (mouseenter)="handleEnter($event, entry.item, entry.index)"
                    (mouseleave)="hovered.set(null)"
                    (click)="handleClick($event, entry.item, entry.index)"
                  >
                    <ng-container
                      [ngTemplateOutlet]="event"
                      [ngTemplateOutletContext]="{ $implicit: entry.item, index: entry.index }"
                    />
                  </button>
                }
                @if (cell.hidden > 0) {
                  <span class="more">{{ t()("Calendar.More").replace("{count}", cell.hidden.toString()) }}</span>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>

    <ng-container *harPortal="hovered() !== null">
      @if (hovered(); as target) {
        <div harCalendarTooltip [origin]="target">
          <ng-container
            [ngTemplateOutlet]="event"
            [ngTemplateOutletContext]="{ $implicit: target.item, index: target.index }"
          />
        </div>
      }
    </ng-container>
  `,
})
export class HarCalendarMonth<T> {
  readonly trackedBy = input.required<IProps<T>["trackedBy"]>();
  readonly data = input.required<IProps<T>["data"]>();
  readonly renderItem = input<IProps<T>["renderItem"]>();
  readonly date = input.required<Date>();
  readonly config = input<IProps<T>["config"]>();
  readonly t = input.required<(key: keyof ICalendarLocale) => string>();
  readonly openDay = output<Date>();
  readonly eventClick = output<ICalendarEventClick<T>>();

  // states
  // Bugün yalnız tarayıcının saatine göre işaretlenir
  private readonly today = signal<Date | null>(null);
  protected readonly hovered = signal<{ item: T & CalendarEvent; index: number; x: number; y: number } | null>(null);

  // variables
  protected readonly CONTENT = CONTENT;
  private readonly weekStartsOn = computed(() => this.config()?.weekStartsOn ?? DEFAULT_WEEK_STARTS_ON);
  protected readonly weekdays = computed(() => getWeekDays(this.date(), this.weekStartsOn()));
  protected readonly weeks = computed(() => {
    const days = getMonthGrid(this.date(), this.weekStartsOn()).map((day) => {
      const start = startOfDay(day);
      const events = eventsInRange(this.data(), start.getTime(), endOfDay(day).getTime());
      const visible = events.slice(0, MAX_VISIBLE_EVENTS).map(({ event, originalIndex }) => ({
        key: `${String(event[this.trackedBy()])}-${originalIndex}`,
        item: event,
        index: originalIndex,
      }));

      return {
        day,
        start,
        visible,
        hidden: events.length - visible.length,
        outside: !isSameMonth(day, this.date()),
      };
    });

    return Array.from({ length: days.length / DAYS_IN_WEEK }, (_, week) =>
      days.slice(week * DAYS_IN_WEEK, (week + 1) * DAYS_IN_WEEK),
    );
  });

  constructor() {
    // effects
    afterNextRender(() => this.today.set(new Date()));
  }

  // methods
  protected isToday(day: Date) {
    const today = this.today();
    return today !== null && isSameDay(day, today);
  }

  protected toWeekday(day: Date) {
    return day.toLocaleString(this.config()?.locale ?? "tr", { weekday: "short" });
  }

  protected handleEnter(event: MouseEvent, item: T & CalendarEvent, index: number) {
    this.hovered.set({ item, index, x: event.clientX, y: event.clientY });
  }

  protected handleClick(event: MouseEvent, item: T & CalendarEvent, index: number) {
    event.stopPropagation();
    this.eventClick.emit({ item, index });
  }
}
