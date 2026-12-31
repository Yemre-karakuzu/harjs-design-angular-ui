import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import type { CalendarConfig } from "./IProps";
import { DEFAULT_WEEK_STARTS_ON, VIEWS, formatCalendarTitle, shiftDate } from "./helpers";
import { HarButton } from "../../form/button";
import { HarSegmentedControl } from "../../form/segmented-control";
import { HarIcon } from "../../icons";
import { HarFlex } from "../../layout/grid-system";
import type ICalendarLocale from "../../../libs/core/application/locales/calendar/ICalendarLocale";
import type { View } from "../../../libs/infrastructure/types";

@Component({
  selector: "div[harCalendarHeader]",
  imports: [HarButton, HarFlex, HarIcon, HarSegmentedControl],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "header" },
  template: `
    <har-flex class="nav" alignItems="center" gap="var(--space-8)">
      <button harButton variant="outlined" color="gray" size="md" (click)="goToday()">{{
        t()("Calendar.Today")
      }}</button>
      <ng-template #left><svg harIcon="CaretLeft" [size]="16" fill="currentColor"></svg></ng-template>
      <button
        harButton
        variant="borderless"
        color="gray"
        [border]="{ radius: 'full' }"
        shape="square"
        size="sm"
        [icon]="{ element: left }"
        [attr.aria-label]="t()('Calendar.Previous')"
        (click)="shift(-1)"
      ></button>
      <ng-template #right><svg harIcon="CaretRight" [size]="16" fill="currentColor"></svg></ng-template>
      <button
        harButton
        variant="borderless"
        color="gray"
        [border]="{ radius: 'full' }"
        shape="square"
        size="sm"
        [icon]="{ element: right }"
        [attr.aria-label]="t()('Calendar.Next')"
        (click)="shift(1)"
      ></button>
      <h2 class="title">{{ title() }}</h2>
    </har-flex>

    <!-- Figma: görünüm seçimi Segmented Control ile yapılır -->
    <har-segmented-control
      size="sm"
      [attr.aria-label]="t()('Calendar.View')"
      [value]="view()"
      [options]="options()"
      (valueChange)="handleView($event)"
    />
  `,
})
export class HarCalendarHeader {
  readonly date = input.required<Date>();
  readonly view = input.required<View>();
  readonly t = input.required<(key: keyof ICalendarLocale) => string>();
  readonly config = input<CalendarConfig>();
  readonly dateChange = output<Date>();
  readonly viewChange = output<View>();

  // variables
  protected readonly title = computed(() =>
    formatCalendarTitle(
      this.date(),
      this.view(),
      this.config()?.locale ?? "tr",
      this.config()?.weekStartsOn ?? DEFAULT_WEEK_STARTS_ON,
    ),
  );
  protected readonly options = computed(() =>
    VIEWS.map((view) => ({ value: view, label: this.t()(`Calendar.View.${view}`) })),
  );

  // methods
  protected goToday() {
    this.dateChange.emit(new Date());
  }

  protected shift(direction: 1 | -1) {
    this.dateChange.emit(shiftDate(this.date(), this.view(), direction));
  }

  protected handleView(view: string | undefined) {
    if (view) this.viewChange.emit(view as View);
  }
}
