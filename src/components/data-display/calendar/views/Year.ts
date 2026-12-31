import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  computed,
  input,
  output,
  signal,
} from "@angular/core";
import type { CalendarConfig, CalendarEvent } from "../IProps";
import {
  DEFAULT_WEEK_STARTS_ON,
  endOfDay,
  eventsInRange,
  getMonthGrid,
  getWeekDays,
  isSameDay,
  isSameMonth,
  startOfDay,
} from "../helpers";
import { HarButton } from "../../../form/button";

@Component({
  selector: "div[harCalendarYear]",
  imports: [HarButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-calendar-year-view" },
  template: `
    @for (item of months(); track item.month.getTime()) {
      <div class="month" (click)="openMonth.emit(item.month)">
        <!-- Düğmenin tıklaması ay kutusuna çıkar; ay bir kez açılsın diye burada ayrıca dinlenmez -->
        <button harButton class="title">{{ item.name }}</button>
        <div class="weekdays">
          @for (day of weekdays(); track day.time) {
            <span>{{ day.name }}</span>
          }
        </div>
        <div class="days">
          @for (cell of item.days; track cell.day.getTime()) {
            <button
              type="button"
              class="day"
              [class.is-outside]="!cell.inMonth"
              [class.is-today]="isToday(cell.day)"
              [class.has-events]="cell.hasEvents"
              [disabled]="!cell.inMonth"
              (click)="handleDay($event, cell.day)"
              >{{ cell.inMonth ? cell.day.getDate() : "" }}</button
            >
          }
        </div>
      </div>
    }
  `,
})
export class HarCalendarYear {
  readonly data = input.required<CalendarEvent[]>();
  readonly date = input.required<Date>();
  readonly config = input<CalendarConfig>();
  readonly openMonth = output<Date>();
  readonly openDay = output<Date>();

  // states
  // Bugün yalnız tarayıcının saatine göre işaretlenir
  private readonly today = signal<Date | null>(null);

  // variables
  private readonly locale = computed(() => this.config()?.locale ?? "tr");
  private readonly weekStartsOn = computed(() => this.config()?.weekStartsOn ?? DEFAULT_WEEK_STARTS_ON);
  private readonly year = computed(() => this.date().getFullYear());
  protected readonly weekdays = computed(() =>
    getWeekDays(new Date(this.year(), 0, 4), this.weekStartsOn()).map((day) => ({
      time: day.getTime(),
      name: day.toLocaleString(this.locale(), { weekday: "narrow" }),
    })),
  );
  protected readonly months = computed(() =>
    Array.from({ length: 12 }, (_, index) => {
      const month = new Date(this.year(), index, 1);
      const days = getMonthGrid(month, this.weekStartsOn()).map((day) => {
        const inMonth = isSameMonth(day, month);
        const hasEvents =
          inMonth && eventsInRange(this.data(), startOfDay(day).getTime(), endOfDay(day).getTime()).length > 0;
        return { day, inMonth, hasEvents };
      });

      return { month, name: month.toLocaleDateString(this.locale(), { month: "long" }), days };
    }),
  );

  constructor() {
    // effects
    afterNextRender(() => this.today.set(new Date()));
  }

  // methods
  protected isToday(day: Date) {
    const today = this.today();
    return today !== null && isSameDay(day, today);
  }

  protected handleDay(event: MouseEvent, day: Date) {
    event.stopPropagation();
    this.openDay.emit(startOfDay(day));
  }
}
