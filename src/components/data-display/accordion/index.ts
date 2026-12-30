import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, model } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/accordion/styles.css";
import { toggleKey } from "./helpers";
import { HarIcon } from "../../icons";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import UID from "../../../libs/infrastructure/shared/UID";

@Component({
  selector: "har-accordion",
  imports: [NgTemplateOutlet, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "'har-accordion indicator-' + indicator()" },
  template: `
    @for (item of items(); track item.key) {
      <div class="item" [class.is-open]="value().includes(item.key)">
        <button
          type="button"
          class="header"
          [id]="uid + '-' + item.key + '-header'"
          [attr.aria-expanded]="value().includes(item.key)"
          [attr.aria-controls]="uid + '-' + item.key + '-panel'"
          [disabled]="item.disabled"
          (click)="handleToggle(item.key)"
        >
          <span class="title"><ng-container [ngTemplateOutlet]="CONTENT.Template(item.title)" />{{ CONTENT.Text(item.title) }}</span>
          <span class="indicator" aria-hidden="true">
            @switch (indicator()) {
              @case ("plus") {
                <svg harIcon="Add" [size]="16"></svg>
              }
              @case ("chevron-close") {
                <svg harIcon="X" [size]="16"></svg>
              }
              @case ("plus-minus") {
                <span class="plus-minus">
                  <span class="bar horizontal"></span>
                  <span class="bar vertical"></span>
                </span>
              }
              @default {
                <svg harIcon="CaretRight" [size]="16"></svg>
              }
            }
          </span>
        </button>
        <div
          class="panel"
          role="region"
          [id]="uid + '-' + item.key + '-panel'"
          [attr.aria-labelledby]="uid + '-' + item.key + '-header'"
        >
          <div class="panel-body">
            <div class="panel-inner"><ng-container [ngTemplateOutlet]="CONTENT.Template(item.content)" />{{ CONTENT.Text(item.content) }}</div>
          </div>
        </div>
      </div>
    }
  `,
})
export class HarAccordion {
  readonly items = input.required<IProps["items"]>();
  readonly multiple = input(true, { transform: booleanAttribute });
  readonly value = model<string[]>([]);
  readonly config = input<IProps["config"]>();

  // hooks
  protected readonly uid = UID.Next("har-accordion");

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly indicator = computed(() => this.config()?.indicator ?? "chevron");

  // methods
  protected handleToggle(key: string) {
    this.value.set(toggleKey(this.value(), key, this.multiple()));
  }
}
