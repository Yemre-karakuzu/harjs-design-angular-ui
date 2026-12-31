import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "../IProps";
import type { CalendarEvent, ICalendarEventClick } from "../IProps";
import { HarCalendarTooltip } from "../HoverTooltip";
import {
  CELL_HEIGHT,
  HOURS_IN_DAY,
  computeEventLayout,
  endOfDay,
  eventsInRange,
  getEventColor,
  getTimeOffset,
  isSameDay,
  startOfDay,
} from "../helpers";
import { HarPortal } from "../../../../libs/core/application/hooks/HarPortal";
import CONTENT from "../../../../libs/infrastructure/shared/CONTENT";

const HOURS = Array.from({ length: HOURS_IN_DAY }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);

/** Gün ve hafta görünümlerinin ortak saat çizelgesi. */
@Component({
  selector: "div[harCalendarTimeGrid]",
  imports: [HarCalendarTooltip, HarPortal, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "har-calendar-time-grid",
    "[class.is-day]": "days().length <= 1",
    "[class.is-week]": "days().length > 1",
    "[style.--calendar-columns]": "columns()",
  },
  template: `
    <ng-template #event let-item let-index="index">
      @let info = { index };
      @let content = CONTENT.Render(renderItem(), item, info);
      <ng-container
        [ngTemplateOutlet]="CONTENT.Template(content)"
        [ngTemplateOutletContext]="CONTENT.Scope(item, info)"
      />{{ CONTENT.Text(content) }}
    </ng-template>

    <div class="head">
      <div class="gutter" aria-hidden="true"></div>
      <div class="days">
        @for (day of days(); track day.getTime()) {
          <div
            class="item"
            [class.is-today]="isToday(day)"
            role="columnheader"
            [attr.aria-current]="isToday(day) ? 'date' : null"
          >
            <span class="day-name">{{ toDayName(day) }}</span>
            <span class="date">{{ day.getDate() }}</span>
          </div>
        }
      </div>
    </div>

    <div #scroll class="body">
      <div class="clocks" aria-hidden="true">
        @for (hour of HOURS; track hour) {
          <div class="clock" [class.is-first]="$first">
            <span>{{ hour }}</span>
          </div>
        }
      </div>

      <div class="board" role="grid">
        <div class="lines">
          @for (hour of HOURS; track hour) {
            <div class="hour-row" [class.is-first]="$first" role="row">
              @for (day of days(); track day.getTime()) {
                <div class="cell" role="gridcell"></div>
              }
            </div>
          }
        </div>

        <div class="events-layer">
          @if (nowLine(); as line) {
            <div class="now-line" [style]="line"></div>
          }
          @for (box of boxes(); track box.key) {
            <div
              class="event-box"
              [style]="box.style"
              (mouseenter)="handleEnter($event, box.item, box.index)"
              (mouseleave)="hovered.set(null)"
              (click)="eventClick.emit({ item: box.item, index: box.index })"
            >
              @if (box.readable) {
                <ng-container
                  [ngTemplateOutlet]="event"
                  [ngTemplateOutletContext]="{ $implicit: box.item, index: box.index }"
                />
              }
            </div>
          }
        </div>
      </div>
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
export class HarCalendarTimeGrid<T> {
  readonly trackedBy = input.required<IProps<T>["trackedBy"]>();
  readonly data = input.required<IProps<T>["data"]>();
  readonly renderItem = input<IProps<T>["renderItem"]>();
  readonly days = input.required<Date[]>();
  readonly config = input<IProps<T>["config"]>();
  readonly eventClick = output<ICalendarEventClick<T>>();

  // refs
  private readonly _scroll = viewChild.required<ElementRef<HTMLElement>>("scroll");

  // states
  // Sunucunun saati tarayıcınınkinden farklı olabilir; şimdiki an yalnız tarayıcıda işaretlenir
  private readonly now = signal<Date | null>(null);
  protected readonly hovered = signal<{ item: T & CalendarEvent; index: number; x: number; y: number } | null>(null);

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly HOURS = HOURS;
  protected readonly columns = computed(() => Math.max(this.days().length, 1));
  protected readonly boxes = computed(() => {
    const width = 100 / this.columns();

    return this.days().flatMap((day, dayIndex) => {
      const dayStart = startOfDay(day).getTime();
      const dayEnd = endOfDay(day).getTime();

      return computeEventLayout<T>(eventsInRange(this.data(), dayStart, dayEnd), dayStart, dayEnd).map(
        ({ event, layout, originalIndex }) => {
          const id = event[this.trackedBy()] as string | number;
          const color = getEventColor(id);

          return {
            key: `${String(id)}-${dayIndex}`,
            item: event,
            index: originalIndex,
            /** Çok kısa etkinlikte metin sığmaz; içerik yalnız ipucunda görünür. */
            readable: layout.height > CELL_HEIGHT / 3,
            style: {
              "background-color": color.bg,
              "border-color": color.border,
              top: `${layout.top}px`,
              height: `${layout.height}px`,
              left: `calc(${width * dayIndex}% + ${(layout.column * width) / layout.totalColumns}% + var(--space-2))`,
              width: `calc(${width / layout.totalColumns}% - var(--space-4))`,
            },
          };
        },
      );
    });
  });
  protected readonly nowLine = computed(() => {
    const now = this.now();
    const todayIndex = this.days().findIndex((day) => this.isToday(day));
    if (!now || todayIndex < 0) return null;

    const width = 100 / this.columns();
    return { top: `${getTimeOffset(now)}px`, left: `${width * todayIndex}%`, width: `${width}%` };
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    // effects
    afterNextRender(() => {
      this.now.set(new Date());
      const timer = setInterval(() => this.now.set(new Date()), 60_000);
      destroyRef.onDestroy(() => clearInterval(timer));

      // Açılışta günün başı değil, içinde bulunulan saat görünür
      const node = this._scroll().nativeElement;
      node.scrollTop = Math.max(0, getTimeOffset(new Date()) - node.clientHeight / 3);
    });
  }

  // methods
  protected isToday(day: Date) {
    const now = this.now();
    return now !== null && isSameDay(day, now);
  }

  protected toDayName(day: Date) {
    const locale = this.config()?.locale ?? "tr";
    return day.toLocaleString(locale, { weekday: "short" }).toLocaleUpperCase(String(locale));
  }

  protected handleEnter(event: MouseEvent, item: T & CalendarEvent, index: number) {
    this.hovered.set({ item, index, x: event.clientX, y: event.clientY });
  }
}
