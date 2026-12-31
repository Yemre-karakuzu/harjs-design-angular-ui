import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, signal, viewChild } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import { HarTransferListItem } from "./Item";
import { collectLeaves, flattenRows, getEnabledKeys, getSelectionSummary, resolveSide, searchTree } from "./helpers";
import type { TransferListKey, TransferListNode, TransferListRow, TransferListSide } from "./helpers";
import { HarCheckbox } from "../../form/checkbox/Checkbox";
import { HarSearchField } from "../../form/search-field";
import type ITransferListLocale from "../../../libs/core/application/locales/transfer-list/ITransferListLocale";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import { getDefaultSearchText, normalizeText } from "../../../libs/infrastructure/shared/SEARCH";
import UID from "../../../libs/infrastructure/shared/UID";

@Component({
  selector: "div[harTransferListPanel]",
  imports: [HarCheckbox, HarSearchField, HarTransferListItem, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "'panel is-' + side()",
    role: "group",
    "[attr.aria-labelledby]": "titleId",
  },
  template: `
    <div class="title" [id]="titleId">
      <ng-container [ngTemplateOutlet]="CONTENT.Template(title())" />{{ CONTENT.Text(title()) }}
    </div>

    @if (hasSearch()) {
      <har-search-field
        size="sm"
        [value]="search()"
        [placeholder]="searchPlaceholder()"
        [aria-label]="searchPlaceholder()"
        [icon]="config()?.icons?.search"
        [disabled]="disabled()"
        [config]="{ locale: locale() }"
        (valueChange)="handleSearch($event)"
      />
    }

    @if (rows().length > 0 && has("selectAll")) {
      <div class="select-all">
        <har-checkbox
          [label]="texts()?.selectAllLabel ?? t()('TransferList.SelectAll')"
          [checked]="summary().state === 'all'"
          [indeterminate]="summary().state === 'some'"
          [disabled]="disabled() || summary().enabled === 0"
          (checkedChange)="toggled.emit(getEnabledKeys(result().nodes))"
        />
        <span class="count"
          ><ng-container [ngTemplateOutlet]="CONTENT.Template(countLabel())" />{{ CONTENT.Text(countLabel()) }}</span
        >
      </div>
    }

    @if (rows().length > 0) {
      <div
        #list
        class="list"
        role="tree"
        [attr.aria-labelledby]="titleId"
        aria-multiselectable="true"
        [attr.aria-disabled]="disabled() || null"
      >
        @for (row of rows(); track row.node.key; let index = $index) {
          <div
            harTransferListItem
            [row]="row"
            [side]="side()"
            [selection]="selected()"
            [renderItem]="renderItem()"
            [icons]="config()?.icons"
            [checkbox]="has('checkbox')"
            [counter]="has('counter')"
            [indent]="hasGroup()"
            [disabled]="disabled()"
            [attr.tabindex]="row.node.key === tabbableKey() ? 0 : -1"
            (toggled)="handleToggle(row)"
            (expanded)="handleExpand(row.node.key)"
            (focus)="activeKey.set(row.node.key)"
            (keydown)="handleKeyDown($event, row, index)"
          ></div>
        }
      </div>
    } @else {
      <div class="empty">
        <ng-container [ngTemplateOutlet]="CONTENT.Template(empty())" />{{ CONTENT.Text(empty()) }}
      </div>
    }
  `,
})
export class HarTransferListPanel<T extends object> {
  readonly side = input.required<TransferListSide>();
  readonly nodes = input.required<TransferListNode<T>[]>();
  readonly selected = input.required<ReadonlySet<TransferListKey>>();
  readonly t = input.required<(key: keyof ITransferListLocale, ...args: unknown[]) => string>();
  readonly locale = input.required<string>();
  readonly renderItem = input<IProps<T>["renderItem"]>();
  readonly searchText = input<IProps<T>["searchText"]>();
  readonly config = input<IProps<T>["config"]>();
  readonly disabled = input(false);
  readonly toggled = output<TransferListKey[]>();

  // refs
  private readonly _list = viewChild<ElementRef<HTMLElement>>("list");

  // states
  protected readonly search = signal("");
  protected readonly activeKey = signal<TransferListKey | undefined>(undefined);
  // states -> Varsayılan durumundan çevrilmiş gruplar; aramada ayrı tutulur ki arama bitince eski görünüm dönsün
  private readonly flipped = signal<ReadonlySet<TransferListKey>>(new Set());
  private readonly searchFlipped = signal<ReadonlySet<TransferListKey>>(new Set());

  // hooks
  protected readonly titleId = UID.Next("har-transfer-list");

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly getEnabledKeys = getEnabledKeys;
  protected readonly texts = computed(() => this.config()?.[this.side()]);
  protected readonly hasSearch = computed(() => this.has("search"));
  private readonly searching = computed(() => this.hasSearch() && this.search().trim().length > 0);
  protected readonly result = computed(() => {
    if (!this.searching()) return { nodes: this.nodes(), opened: new Set<TransferListKey>() };

    const locale = this.locale();
    const searchText = this.searchText();
    const needle = normalizeText(this.search().trim(), locale);
    return searchTree(this.nodes(), ({ item, key }) =>
      normalizeText(searchText?.(item) ?? getDefaultSearchText(item, key), locale).includes(needle),
    );
  });
  protected readonly rows = computed(() => {
    const { nodes, opened } = this.result();
    const isOpen = this.config()?.defaultExpanded ?? false;
    const flipped = this.searching() ? this.searchFlipped() : this.flipped();

    return flattenRows(nodes, (key) => (this.searching() ? opened.has(key) : isOpen) !== flipped.has(key));
  });
  protected readonly summary = computed(() => getSelectionSummary(this.result().nodes, this.selected()));
  protected readonly hasGroup = computed(() => this.result().nodes.some((node) => node.group));
  // Tab ile listeye tek durakta girilir; son odaklanan satır taşındıysa ilk satıra dönülür
  protected readonly tabbableKey = computed(() => {
    const active = this.activeKey();
    return this.rows().some((row) => row.node.key === active) ? active : this.rows()[0]?.node.key;
  });
  protected readonly searchPlaceholder = computed(
    () =>
      this.texts()?.searchPlaceholder ??
      this.t()(this.side() === "source" ? "TransferList.Source.Search" : "TransferList.Target.Search"),
  );
  protected readonly title = computed(() => {
    const title = this.texts()?.title;
    const count = collectLeaves(this.nodes()).length;
    if (typeof title === "function") return title(count);
    if (title !== undefined && title !== null) return title;
    return this.side() === "source"
      ? this.t()("TransferList.Source.Title")
      : this.t()("TransferList.Target.Title", count);
  });
  protected readonly countLabel = computed(() => {
    const { total } = this.summary();
    return (
      this.texts()?.countLabel?.(total) ??
      this.t()(total === 1 ? "TransferList.Count.One" : "TransferList.Count", total)
    );
  });
  protected readonly empty = computed(() =>
    this.searching() && this.nodes().length > 0
      ? this.t()("TransferList.NoResults")
      : (this.texts()?.empty ?? this.t()("TransferList.Empty")),
  );

  // methods
  protected has(option: "search" | "selectAll" | "checkbox" | "counter") {
    return resolveSide(this.config()?.[option], this.side());
  }

  protected handleSearch(text: string) {
    this.search.set(text);
    this.searchFlipped.set(new Set());
  }

  protected handleExpand(key: TransferListKey) {
    const target = this.searching() ? this.searchFlipped : this.flipped;
    const next = new Set(target());
    if (!next.delete(key)) next.add(key);
    target.set(next);
  }

  protected handleToggle(row: TransferListRow<T>) {
    if (!this.disabled()) this.toggled.emit(getEnabledKeys([row.node]));
  }

  private focusRow(index: number) {
    const element = this._list()?.nativeElement.children[index];
    if (element instanceof HTMLElement) element.focus();
  }

  protected handleKeyDown(event: KeyboardEvent, row: TransferListRow<T>, index: number) {
    // Satır içindeki özel bir input ya da düğmenin tuşlarına karışma
    if (event.target !== event.currentTarget) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const { node, expanded, parentKey } = row;

    switch (event.key) {
      case "ArrowDown":
        this.focusRow(index + 1);
        break;
      case "ArrowUp":
        this.focusRow(index - 1);
        break;
      case "Home":
        this.focusRow(0);
        break;
      case "End":
        this.focusRow(this.rows().length - 1);
        break;
      case "ArrowRight":
        if (node.group && !expanded) this.handleExpand(node.key);
        else if (expanded) this.focusRow(index + 1);
        break;
      case "ArrowLeft":
        if (expanded) this.handleExpand(node.key);
        else if (parentKey !== undefined) this.focusRow(this.rows().findIndex((other) => other.node.key === parentKey));
        break;
      case "Enter":
        if (node.group) this.handleExpand(node.key);
        else this.handleToggle(row);
        break;
      case " ":
        this.handleToggle(row);
        break;
      default:
        return;
    }

    event.preventDefault();
  }
}
