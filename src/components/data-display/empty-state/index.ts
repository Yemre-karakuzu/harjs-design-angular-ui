import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/empty-state/styles.css";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";

// Caner'in Empty State Figma bileşenlerinden dışa aktarılan 72×56 vektörler; renkler CSS'ten gelir.
const BACKDROP =
  "M30 2H42C48.3652 2 54.4697 4.52856 58.9706 9.02944C63.4714 13.5303 66 19.6348 66 26C66 32.3652 63.4714 38.4697 58.9706 42.9706C54.4697 47.4714 48.3652 50 42 50H30C23.6348 50 17.5303 47.4714 13.0294 42.9706C8.52856 38.4697 6 32.3652 6 26C6 19.6348 8.52856 13.5303 13.0294 9.02944C17.5303 4.52856 23.6348 2 30 2Z";

const ILLUSTRATION_PATHS = {
  inbox: "M54 25V42H18V25L25 12H47L54 25ZM18 25H29L32 30H40L43 25H54M34 8V4M48 7L51 4M22 7L19 4",
  search:
    "M37 39H18V12H49V24M24 20H43M24 27H34M24 33H32M52 41L60 49M54 35C54 37.3869 53.0518 39.6761 51.364 41.364C49.6761 43.0518 47.3869 44 45 44C42.6131 44 40.3239 43.0518 38.636 41.364C36.9482 39.6761 36 37.3869 36 35C36 32.6131 36.9482 30.3239 38.636 28.636C40.3239 26.9482 42.6131 26 45 26C47.3869 26 49.6761 26.9482 51.364 28.636C53.0518 30.3239 54 32.6131 54 35Z",
} as const;

@Component({
  selector: "har-empty-state",
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-empty-state", "[attr.title]": "null" },
  template: `
    @if (!CONTENT.IsEmpty(illustration())) {
      <div class="illustration-wrap" aria-hidden="true">
        @if (drawing(); as path) {
          <svg class="illustration" viewBox="0 0 72 56" fill="none" aria-hidden="true">
            <path class="backdrop" [attr.d]="BACKDROP" />
            <path class="drawing" [attr.d]="path" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        } @else {
          <ng-container [ngTemplateOutlet]="CONTENT.Template(illustration())" />{{ CONTENT.Text(illustration()) }}
        }
      </div>
    }
    @if (!CONTENT.IsEmpty(title()) || !CONTENT.IsEmpty(description())) {
      <div class="copy">
        @if (!CONTENT.IsEmpty(title())) {
          <h3 class="title"><ng-container [ngTemplateOutlet]="CONTENT.Template(title())" />{{ CONTENT.Text(title()) }}</h3>
        }
        @if (!CONTENT.IsEmpty(description())) {
          <p class="description"><ng-container [ngTemplateOutlet]="CONTENT.Template(description())" />{{ CONTENT.Text(description()) }}</p>
        }
      </div>
    }
    @if (!CONTENT.IsEmpty(action())) {
      <div class="action"><ng-container [ngTemplateOutlet]="CONTENT.Template(action())" />{{ CONTENT.Text(action()) }}</div>
    }
  `,
})
export class HarEmptyState {
  readonly illustration = input<IProps["illustration"]>("inbox");
  readonly title = input<IProps["title"]>();
  readonly description = input<IProps["description"]>();
  readonly action = input<IProps["action"]>();

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly BACKDROP = BACKDROP;
  protected readonly drawing = computed(() => {
    const name = this.illustration();
    return name === "inbox" || name === "search" ? ILLUSTRATION_PATHS[name] : null;
  });
}
