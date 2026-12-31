import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type IProps from "./IProps";
import "../../../assets/css/components/charts/pie/styles.css";
import { formatPercent, getConicGradient, getSlices } from "./helpers";

@Component({
  selector: "har-pie",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-pie-chart-wrapper", "[attr.title]": "null" },
  template: `
    <div class="title">
      <span>{{ title() }}</span>
    </div>
    <div>
      <div
        class="har-pie-chart"
        aria-hidden="true"
        [style.background]="gradient()"
        [style.width.px]="size()"
        [style.height.px]="size()"
      >
        <article></article>
      </div>
      <div class="information-field">
        @for (slice of slices(); track slice.key) {
          <article>
            <span [style.background-color]="slice.background"
              ><span [style.color]="slice.color">{{ formatPercent(slice.percent) }}</span></span
            >
            <span>{{ slice.text }}</span>
          </article>
        }
      </div>
    </div>
  `,
})
export class HarPie {
  readonly title = input.required<IProps["title"]>();
  readonly data = input.required<IProps["data"]>();
  readonly size = input<IProps["size"]>();

  // variables
  protected readonly formatPercent = formatPercent;
  protected readonly slices = computed(() => getSlices(this.data()));
  protected readonly gradient = computed(() => getConicGradient(this.slices()));
}
