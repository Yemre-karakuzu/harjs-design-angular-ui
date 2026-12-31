import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import type { ITransferListConfig } from "./IProps";
import { HarCheckbox } from "../../form/checkbox/Checkbox";
import { HarIcon } from "../../icons";
import { getSelectionSummary } from "./helpers";
import type { TransferListKey, TransferListRow, TransferListSide } from "./helpers";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";

// Kullanıcının çizdiği düğme, bağlantı gibi öğeler satırı seçmeden kendi işini yapar.
const INTERACTIVE = "a, button, input, select, textarea, label, [role='button']";

@Component({
  selector: "div[harTransferListItem]",
  imports: [HarCheckbox, HarIcon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "item",
    "[class.is-group]": "row().node.group",
    "[class.is-expanded]": "row().expanded",
    "[class.is-selected]": "selected()",
    "[class.is-disabled]": "isDisabled()",
    role: "treeitem",
    "[attr.data-key]": "row().node.key",
    "[attr.aria-level]": "row().level + 1",
    "[attr.aria-posinset]": "row().index + 1",
    "[attr.aria-setsize]": "row().siblings",
    "[attr.aria-expanded]": "row().node.group ? row().expanded : null",
    "[attr.aria-checked]": "checkbox() ? (partial() ? 'mixed' : selected()) : null",
    "[attr.aria-selected]": "checkbox() ? null : selected()",
    "[attr.aria-disabled]": "isDisabled() || null",
    "[style.--_level]": "row().level",
    "(click)": "handleClick($event)",
  },
  template: `
    @if (row().node.group) {
      <span class="expander" [class.is-rotating]="!icons()?.collapse" aria-hidden="true" (click)="handleExpand($event)">
        @if ((row().expanded && icons()?.collapse) || icons()?.expand; as icon) {
          <ng-container [ngTemplateOutlet]="CONTENT.Template(icon)" />
          @if (CONTENT.IconName(icon); as name) {
            <svg [harIcon]="name"></svg>
          }
        } @else {
          <svg harIcon="CaretRight" [size]="16"></svg>
        }
      </span>
    } @else if (indent()) {
      <span class="expander-space" aria-hidden="true"></span>
    }

    <!-- Durumu satırın kendisi (aria-checked) bildirir; kutu yalnız görünümdür, tıklamayı satır karşılar -->
    @if (checkbox()) {
      <span class="check" aria-hidden="true">
        <har-checkbox
          [checked]="selected()"
          [indeterminate]="partial()"
          [disabled]="isDisabled()"
          [focusable]="false"
        />
      </span>
    }

    <div class="content">
      @let content = CONTENT.Render(renderItem(), row().node.item, info());
      <ng-container
        [ngTemplateOutlet]="CONTENT.Template(content)"
        [ngTemplateOutletContext]="CONTENT.Scope(row().node.item, info())"
      />{{ CONTENT.Text(content) }}
    </div>

    @if (row().node.group && counter()) {
      <span class="counter">{{ summary().selected }}/{{ summary().total }}</span>
    }
  `,
})
export class HarTransferListItem<T extends object> {
  readonly row = input.required<TransferListRow<T>>();
  readonly side = input.required<TransferListSide>();
  readonly selection = input.required<ReadonlySet<TransferListKey>>();
  readonly renderItem = input<IProps<T>["renderItem"]>();
  readonly icons = input<ITransferListConfig["icons"]>();
  readonly checkbox = input(true);
  readonly counter = input(true);
  /** Panelde grup varsa yapraklar da ok genişliği kadar içeride başlar. */
  readonly indent = input(false);
  readonly disabled = input(false);
  readonly toggled = output<void>();
  readonly expanded = output<void>();

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly summary = computed(() => getSelectionSummary([this.row().node], this.selection()));
  protected readonly isDisabled = computed(() => this.disabled() || this.summary().enabled === 0);
  protected readonly selected = computed(() => this.summary().state === "all");
  protected readonly partial = computed(() => this.summary().state === "some");
  protected readonly info = computed(() => {
    const { node, level, index, expanded } = this.row();
    return {
      index,
      side: this.side(),
      level,
      group: node.group,
      expanded,
      disabled: this.isDisabled(),
      selected: this.selected(),
      indeterminate: this.partial(),
      selectedCount: this.summary().selected,
      totalCount: this.summary().total,
      parents: node.parents,
    };
  });

  // methods
  protected handleClick(event: MouseEvent) {
    const interactive = (event.target as Element).closest(INTERACTIVE);
    if (interactive && (event.currentTarget as Element).contains(interactive)) return;

    this.toggled.emit();
  }

  protected handleExpand(event: MouseEvent) {
    event.stopPropagation();
    this.expanded.emit();
  }
}
