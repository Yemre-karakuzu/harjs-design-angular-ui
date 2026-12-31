import {
  ChangeDetectionStrategy,
  Component,
  afterRenderEffect,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import type { ITreeViewSelection } from "./IProps";
import "../../../assets/css/components/data-display/tree-view/styles.css";
import { HarTreeViewNode } from "./Node";
import type { ITreeViewShared } from "./Node";
import {
  buildTree,
  collectLeaves,
  findByPrefix,
  flattenNodes,
  flattenRows,
  getCheckedLeaves,
  getExpandableKeys,
  getRangeKeys,
  searchTree,
  summarizeTree,
  toggleChecked,
  toggleKeys,
} from "./helpers";
import type { TreeViewKey, TreeViewNode } from "./helpers";
import { HarButton } from "../../form/button";
import { HarSearchField } from "../../form/search-field";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ITreeViewLocale from "../../../libs/core/application/locales/tree-view/ITreeViewLocale";
import TreeViewEN from "../../../libs/core/application/locales/tree-view/en";
import TreeViewTR from "../../../libs/core/application/locales/tree-view/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import { getDefaultSearchText, normalizeText } from "../../../libs/infrastructure/shared/SEARCH";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

// Kullanıcının çizdiği düğme gibi öğeler satırı seçmeden kendi işini yapar.
const INTERACTIVE = "button, input, select, textarea, label, [role='button']";
const LINK = "a[href]";

// Yazarak arama bu süre (ms) boyunca harf gelmezse baştan başlar.
const TYPEAHEAD_RESET = 500;

const EMPTY_KEYS: ReadonlySet<TreeViewKey> = new Set();

const toKeys = (value: TreeViewKey | TreeViewKey[] | null | undefined): TreeViewKey[] =>
  Array.isArray(value) ? value : value === null || value === undefined ? [] : [value];

const flipKey = (keys: ReadonlySet<TreeViewKey>, key: TreeViewKey) => new Set(toggleKeys(keys, [key]));

/**
 * @example
 * ```html
 * <har-tree-view [data]="files" [itemKey]="itemKey" [renderItem]="item" [(value)]="selected" />
 * <ng-template #item let-file>{{ file.title }}</ng-template>
 * ```
 */
@Component({
  selector: "har-tree-view",
  imports: [HarButton, HarSearchField, HarTreeViewNode, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_treeViewClassName()",
    // Bu nitelikler kök yerine ağacın kendisine gider
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
  },
  template: `
    @if (hasTitle() || expandAll()) {
      <div class="header">
        @if (hasTitle()) {
          <div class="title" [id]="titleId">
            <ng-container [ngTemplateOutlet]="CONTENT.Template(config()?.title)" />{{ CONTENT.Text(config()?.title) }}
          </div>
        }
        @if (expandAll(); as look) {
          <button
            harButton
            [variant]="look.variant ?? 'borderless'"
            [color]="look.color ?? 'gray'"
            [size]="look.size ?? 'sm'"
            [border]="look.border ?? { radius: '8' }"
            [disabled]="expandable().length === 0"
            (click)="handleExpandAll()"
            >{{
              allExpanded()
                ? (config()?.texts?.collapseAll ?? t("TreeView.CollapseAll"))
                : (config()?.texts?.expandAll ?? t("TreeView.ExpandAll"))
            }}</button
          >
        }
      </div>
    }

    @if (config()?.search) {
      <har-search-field
        size="sm"
        [value]="search()"
        [placeholder]="config()?.texts?.search ?? t('TreeView.Search')"
        [aria-label]="config()?.texts?.search ?? t('TreeView.Search')"
        [icon]="config()?.icons?.search"
        [disabled]="disabled()"
        [config]="{ locale: locale() }"
        (valueChange)="handleSearch($event)"
      />
    }

    @if (rows().length > 0) {
      <div
        class="tree"
        role="tree"
        [attr.aria-label]="ariaLabel() ?? (hasTitle() || ariaLabelledBy() ? null : t('TreeView.Label'))"
        [attr.aria-labelledby]="ariaLabelledBy() ?? (hasTitle() && !ariaLabel() ? titleId : null)"
        [attr.aria-multiselectable]="multiple() || null"
        [attr.aria-disabled]="disabled() || null"
      >
        @for (node of result().nodes; track node.key) {
          <div
            harTreeViewNode
            [node]="node"
            [level]="0"
            [index]="$index"
            [siblings]="result().nodes.length"
            [shared]="shared"
          ></div>
        }
      </div>
    } @else {
      <div class="empty">
        <ng-container [ngTemplateOutlet]="CONTENT.Template(empty())" />{{ CONTENT.Text(empty()) }}
      </div>
    }

    <div class="sr-only" aria-live="polite">
      @for (message of [announcement()]; track message.id) {
        <span>{{ message.text }}</span>
      }
    </div>
  `,
})
export class HarTreeView<
  T extends object,
  V extends TreeViewKey | TreeViewKey[] | null | undefined = TreeViewKey | TreeViewKey[] | null | undefined,
> {
  readonly data = input.required<IProps<T>["data"]>();
  readonly itemKey = input.required<IProps<T>["itemKey"]>();
  readonly value = model<V>();
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly renderItem = input<IProps<T>["renderItem"]>();
  readonly variant = input<IProps<T>["variant"]>("surface");
  readonly color = input<IProps<T>["color"]>("primary");
  readonly border = input<IProps<T>["border"]>({ radius: "6" });
  readonly size = input<IProps<T>["size"]>("md");
  readonly expanded = input<IProps<T>["expanded"]>();
  readonly defaultExpanded = input<IProps<T>["defaultExpanded"], IProps<T>["defaultExpanded"] | "">(false, {
    // Şablondaki yalın `defaultExpanded` yazımı boş metin olarak gelir
    transform: (value) => (value === "" ? true : value),
  });
  readonly itemLazy = input<IProps<T>["itemLazy"]>();
  readonly loadItems = input<IProps<T>["loadItems"]>();
  readonly itemDisabled = input<IProps<T>["itemDisabled"]>();
  readonly searchText = input<IProps<T>["searchText"]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly config = input<IProps<T>["config"]>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });

  readonly expandedChange = output<TreeViewKey[]>();
  /** Seçimle birlikte öğeleri de verir. */
  readonly selectionChange = output<ITreeViewSelection<T>>();

  // refs
  private readonly _rows = new Map<TreeViewKey, HTMLElement>();
  private readonly _loading = new Set<TreeViewKey>();
  private _anchor: TreeViewKey | undefined;
  private _typeahead = { text: "", time: 0 };

  // states
  // Verilen `expanded` geçerlidir; verilmezse kullanıcının açtıkları, ilk seferde `defaultExpanded` kullanılır
  private readonly expandedState = linkedSignal<TreeViewKey[] | undefined, TreeViewKey[]>({
    source: this.expanded,
    computation: (expanded, previous) => expanded ?? previous?.value ?? untracked(() => this.getInitialExpanded()),
  });
  private readonly activeKey = signal<TreeViewKey | undefined>(undefined);
  protected readonly announcement = signal({ id: 0, text: "" });
  // states -> Search; aramada çevrilen gruplar ayrı tutulur ki arama bitince eski görünüm dönsün
  protected readonly search = signal("");
  private readonly searchToggled = signal(EMPTY_KEYS);
  // states -> Lazy
  private readonly loaded = signal<ReadonlyMap<TreeViewKey, T[]>>(new Map());
  private readonly status = signal<ReadonlyMap<TreeViewKey, "loading" | "error">>(new Map());

  // hooks
  protected readonly titleId = UID.Next("har-tree-view");
  protected readonly locale = computed(() => String(this.config()?.locale ?? "tr"));
  protected readonly t = useTranslation<ITreeViewLocale>(this.locale, { tr: TreeViewTR, en: TreeViewEN }).t;

  // variables
  protected readonly CONTENT = CONTENT;
  private readonly checkbox = computed(() => Boolean(this.multiple() && this.config()?.checkbox));
  private readonly tree = computed(() =>
    buildTree(this.data(), {
      getKey: this.itemKey(),
      isDisabled: this.itemDisabled(),
      isLazy: this.loadItems() ? this.itemLazy() : undefined,
      loaded: this.loaded(),
    }),
  );
  private readonly searching = computed(() => Boolean(this.config()?.search) && this.search().trim().length > 0);
  protected readonly result = computed(() => {
    if (!this.searching()) return { nodes: this.tree(), opened: EMPTY_KEYS };

    const locale = this.locale();
    const searchText = this.searchText();
    const needle = normalizeText(this.search().trim(), locale);
    return searchTree(this.tree(), ({ item, key }) =>
      normalizeText(searchText?.(item) ?? (getDefaultSearchText(item, key) || String(key)), locale).includes(needle),
    );
  });
  private readonly selectedKeys = computed(() => toKeys(this.value()));
  private readonly selected = computed(() => new Set(this.selectedKeys()));
  private readonly summaries = computed(() =>
    summarizeTree(
      this.result().nodes,
      this.checkbox() ? getCheckedLeaves(this.tree(), this.selected()) : this.selected(),
    ),
  );
  private readonly expandedKeys = computed(() => new Set(this.expandedState()));
  private readonly isExpanded = (key: TreeViewKey) =>
    this.searching() ? this.result().opened.has(key) !== this.searchToggled().has(key) : this.expandedKeys().has(key);
  protected readonly rows = computed(() => flattenRows(this.result().nodes, this.isExpanded));
  protected readonly expandable = computed(() => getExpandableKeys(this.result().nodes));
  protected readonly allExpanded = computed(
    () => this.expandable().length > 0 && this.expandable().every(this.isExpanded),
  );
  // Tab ile ağaca tek durakta girilir: son odaklanan satır, yoksa seçili satır, yoksa ilk satır
  private readonly tabbableKey = computed(
    () =>
      (
        this.rows().find((row) => row.node.key === this.activeKey()) ??
        this.rows().find((row) => !this.checkbox() && this.selected().has(row.node.key)) ??
        this.rows()[0]
      )?.node.key,
  );
  protected readonly hasTitle = computed(() => !CONTENT.IsEmpty(this.config()?.title));
  protected readonly expandAll = computed(() => {
    const option = this.config()?.expandAll;
    return option === true ? {} : option || null;
  });
  protected readonly empty = computed(() => {
    const texts = this.config()?.texts;
    return this.searching() && this.tree().length > 0
      ? (texts?.noResults ?? this.t("TreeView.NoResults"))
      : (texts?.empty ?? this.t("TreeView.Empty"));
  });
  protected readonly _treeViewClassName = computed(() => {
    const indent = this.config()?.indent ?? true;
    return [
      "har-tree-view",
      ...Utils.GetClassName(this.variant(), undefined, this.color(), this.border(), this.size()),
      indent ? "has-indent" : undefined,
      indent && (this.config()?.guide ?? true) ? "has-guide" : undefined,
      this.disabled() ? "is-disabled" : undefined,
    ]
      .filter(Boolean)
      .join(" ");
  });

  constructor() {
    // effects
    // Açık olup alt öğeleri henüz gelmemiş grupları yükler; `expanded` ve `defaultExpanded` ile açılanlar da buradan
    // geçer. Yükleme yalnız tarayıcıda başlar, süren ve hatalı yüklemeler `status` ile elenir.
    afterRenderEffect(() => {
      const pending = this.rows().filter(
        ({ node, expanded }) => expanded && node.lazy && !this.status().has(node.key),
      );
      untracked(() => pending.forEach(({ node }) => void this.handleLoad(node)));
    });
  }

  // methods
  private getInitialExpanded(): TreeViewKey[] {
    const initial = this.defaultExpanded();
    if (Array.isArray(initial)) return initial;
    return initial ? getExpandableKeys(buildTree(this.data(), { getKey: this.itemKey() })) : [];
  }

  private readonly announce = (text: string) => {
    this.announcement.set({ id: this.announcement().id + 1, text });
  };

  private readonly commit = (next: TreeViewKey[]) => {
    const items = new Map(flattenNodes(this.tree()).map((node) => [node.key, node.item]));
    if (!this.multiple() && !items.has(next[0])) return;

    // Tipi kullanıcının bağladığı değer belirler; tekli seçimde anahtar, çokluda dizi verilir
    this.value.set((this.multiple() ? next : next[0]) as V);
    this.selectionChange.emit({ value: next, items: next.flatMap((key) => items.get(key) ?? []) });
  };

  private readonly commitExpanded = (next: TreeViewKey[]) => {
    this.expandedState.set(next);
    this.expandedChange.emit(next);
  };

  private readonly setStatus = (key: TreeViewKey, next?: "loading" | "error") => {
    const statuses = new Map(this.status());
    if (next) statuses.set(key, next);
    else statuses.delete(key);
    this.status.set(statuses);
  };

  private readonly handleSelect = (node: TreeViewNode<T>, mode: "replace" | "toggle" | "range" = "replace") => {
    if (this.disabled() || node.disabled) return;

    if (!this.multiple()) {
      if (!this.selected().has(node.key)) this.commit([node.key]);
      return;
    }

    if (mode === "range") {
      this.commit(getRangeKeys(this.rows(), this._anchor ?? node.key, node.key));
      return;
    }

    this._anchor = node.key;
    this.commit(mode === "toggle" ? toggleKeys(this.selectedKeys(), [node.key]) : [node.key]);
  };

  private readonly handleCheck = (node: TreeViewNode<T>) => {
    if (this.disabled() || collectLeaves([node]).every((leaf) => leaf.disabled)) return;
    this.commit(toggleChecked(this.tree(), this.selected(), node));
  };

  private readonly handleSelectAll = () => {
    if (this.disabled()) return;

    const nodes = this.checkbox() ? collectLeaves(this.result().nodes) : this.rows().map((row) => row.node);
    this.commit([...new Set([...this.selectedKeys(), ...nodes.filter((node) => !node.disabled).map((node) => node.key)])]);
  };

  private readonly handleExpand = (node: TreeViewNode<T>) => {
    // Hatayla kalan grup kapatılıp açıldığında yeniden yüklenir
    if (this.status().get(node.key) === "error") this.setStatus(node.key);

    if (this.searching()) this.searchToggled.set(flipKey(this.searchToggled(), node.key));
    else this.commitExpanded(toggleKeys(this.expandedKeys(), [node.key]));
  };

  protected readonly handleExpandAll = () => {
    if (this.searching()) {
      this.searchToggled.set(new Set(
        this.expandable().filter((key) => this.result().opened.has(key) === this.allExpanded()),
      ));
      return;
    }

    const others = [...this.expandedKeys()].filter((key) => !this.expandable().includes(key));
    this.commitExpanded(this.allExpanded() ? others : [...others, ...this.expandable()]);
  };

  protected readonly handleSearch = (text: string) => {
    this.search.set(text);
    this.searchToggled.set(EMPTY_KEYS);
  };

  private readonly handleLoad = async (node: TreeViewNode<T>) => {
    const loadItems = this.loadItems();
    if (!loadItems || this._loading.has(node.key)) return;

    this._loading.add(node.key);
    this.setStatus(node.key, "loading");

    try {
      const items = await loadItems(node.item);
      this.loaded.set(new Map(this.loaded()).set(node.key, items));
      this.setStatus(node.key);
      this.announce(this.t("TreeView.Announce.Loaded", items.length));
    } catch {
      this.setStatus(node.key, "error");
      this.announce(this.config()?.texts?.loadError ?? this.t("TreeView.Load.Error"));
    } finally {
      this._loading.delete(node.key);
    }
  };

  private readonly handleClick = (event: MouseEvent, node: TreeViewNode<T>) => {
    const row = event.currentTarget as HTMLElement;
    const target = event.target as Element;
    const interactive = target.closest(INTERACTIVE);
    if (interactive && row.contains(interactive)) return;

    if (target.closest(LINK)) {
      // Bağlantı satırın kendisi sayılır; odak satırda kalır ki ok tuşları çalışmaya devam etsin
      row.focus({ preventScroll: true });
      if (this.checkbox()) return;
    }

    const modified = event.ctrlKey || event.metaKey || event.shiftKey;
    const expands = node.group && (this.config()?.expandOn ?? "row") === "row";

    if (this.checkbox()) {
      if (expands) this.handleExpand(node);
      else this.handleCheck(node);
      return;
    }

    this.handleSelect(node, event.shiftKey ? "range" : modified ? "toggle" : "replace");
    if (expands && !(this.multiple() && modified)) this.handleExpand(node);
  };

  private readonly focusRow = (index: number) => {
    const row = this.rows()[index];
    if (row) this._rows.get(row.node.key)?.focus();
    return row;
  };

  private readonly handleTypeahead = (character: string, time: number, index: number) => {
    const previous = time - this._typeahead.time < TYPEAHEAD_RESET ? this._typeahead.text : "";
    const letter = normalizeText(character, this.locale());
    // Aynı harfe arka arkaya basmak eşleşmeler arasında dolaşır
    const text = previous === letter ? letter : previous + letter;
    this._typeahead = { text, time };

    this.focusRow(
      findByPrefix(
        this.rows().map(({ node }) =>
          normalizeText(this._rows.get(node.key)?.querySelector(".content")?.textContent?.trim() ?? "", this.locale()),
        ),
        index,
        text,
      ),
    );
  };

  private readonly handleMove = (event: KeyboardEvent, node: TreeViewNode<T>, index: number) => {
    const row = this.focusRow(index);
    if (!row || !event.shiftKey || !this.multiple() || this.checkbox()) return;

    this._anchor ??= node.key;
    this.handleSelect(row.node, "range");
  };

  private readonly handleKeyDown = (event: KeyboardEvent, node: TreeViewNode<T>) => {
    // Satır içindeki özel bir input ya da düğmenin tuşlarına karışma
    if (event.target !== event.currentTarget || event.altKey) return;

    if (event.ctrlKey || event.metaKey) {
      if (!this.multiple() || event.key.toLowerCase() !== "a") return;
      event.preventDefault();
      this.handleSelectAll();
      return;
    }

    const index = this.rows().findIndex((row) => row.node.key === node.key);
    if (index === -1) return;
    const { expanded: isOpen, parentKey } = this.rows()[index];
    const link = (event.currentTarget as HTMLElement).querySelector<HTMLElement>(LINK);

    switch (event.key) {
      case "ArrowDown":
        this.handleMove(event, node, index + 1);
        break;
      case "ArrowUp":
        this.handleMove(event, node, index - 1);
        break;
      case "Home":
        this.focusRow(0);
        break;
      case "End":
        this.focusRow(this.rows().length - 1);
        break;
      case "ArrowRight":
        if (node.group && !isOpen) this.handleExpand(node);
        else if (isOpen && node.children.length > 0) this.focusRow(index + 1);
        break;
      case "ArrowLeft":
        if (isOpen) this.handleExpand(node);
        else if (parentKey !== undefined) this.focusRow(this.rows().findIndex((row) => row.node.key === parentKey));
        break;
      case "Enter":
        if (link) {
          link.click();
        } else if (this.checkbox()) {
          if (node.group) this.handleExpand(node);
          else this.handleCheck(node);
        } else {
          this.handleSelect(node);
          if (node.group) this.handleExpand(node);
        }
        break;
      case " ":
        if (this.checkbox()) this.handleCheck(node);
        else this.handleSelect(node, event.shiftKey ? "range" : "toggle");
        break;
      default:
        if (event.key.length !== 1) return;
        this.handleTypeahead(event.key, event.timeStamp, index);
    }

    event.preventDefault();
  };

  /** Bütün düğümler aynı nesneyi alır; işleyicilerden sonra kurulmalıdır. */
  protected readonly shared: ITreeViewShared<T> = {
    renderItem: this.renderItem,
    size: computed(() => this.size() ?? "md"),
    color: computed(() => this.color() ?? "primary"),
    disabled: this.disabled,
    checkbox: this.checkbox,
    animation: computed(() => this.config()?.animation ?? true),
    icons: computed(() => this.config()?.icons),
    hasGroup: computed(() => this.result().nodes.some((node) => node.group)),
    tabbableKey: this.tabbableKey,
    selected: this.selected,
    summaries: this.summaries,
    status: this.status,
    texts: computed(() => {
      const texts = this.config()?.texts;
      return {
        groupEmpty: texts?.groupEmpty ?? this.t("TreeView.Group.Empty"),
        loadError: texts?.loadError ?? this.t("TreeView.Load.Error"),
        retry: texts?.retry ?? this.t("TreeView.Load.Retry"),
      };
    }),
    isExpanded: this.isExpanded,
    rows: this._rows,
    onClick: this.handleClick,
    onKeyDown: this.handleKeyDown,
    onFocus: (key) => this.activeKey.set(key),
    onExpand: this.handleExpand,
    onCheck: this.handleCheck,
    onRetry: (node) => this.setStatus(node.key),
  };
}
