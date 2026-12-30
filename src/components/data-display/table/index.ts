import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import type { ITableRowClick, ITableRowEdit, ITableSearch, ITableSort, Sort, TableSettings } from "./IProps";
import "../../../assets/css/components/data-display/table/styles.css";
import { HarCheckbox } from "../../form/checkbox/Checkbox";
import { HarIcon } from "../../icons";
import { HarFlex } from "../../layout/grid-system/flex/Flex";
import { HarPagination } from "../../navigation/pagination";
import { HarTableColumnsPopup } from "./ColumnsPopup";
import { HarTableFilterPopup } from "./FilterPopup";
import type { ITableFilter } from "./FilterPopup";
import {
  BuildColumnGroups,
  COLUMNS_POPUP_WIDTH,
  ExtractKey,
  FILTER_POPUP_WIDTH,
  GetColumnId,
  GetColumnOrderStorageKey,
  GetColumnPdfStorageKey,
  GetColumnStorageKey,
  GetColumnValue,
  LoadColumnOrder,
  LoadColumnPdf,
  LoadColumnVisibility,
  OpenAllSubrows,
  PlaceTablePopup,
  SaveColumnOrder,
  SaveColumnPdf,
  SaveColumnVisibility,
} from "./Helpers";
import { HarTableBody } from "./body/TBody";
import { HarTableActions } from "./header/ActionButtons";
import { HarTableHeadCell } from "./header/HeadCell";
import { HarTableSearchCell } from "./header/SearchCell";
import {
  BuildSearchQuery,
  CountActiveSearches,
  MatchesGlobalSearch,
  MergeVisibleOrder,
  NextSortDirection,
} from "./search";
import { getTableSelectionState } from "./selection";
import useStickyColumns from "./state/useStickyColumns";
import useTableQuery from "./state/useTableQuery";
import useTableSearch, { VALUELESS_OPERATORS } from "./state/useTableSearch";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ITableLocale from "../../../libs/core/application/locales/table/ITableLocale";
import TableEN from "../../../libs/core/application/locales/table/en";
import TableTR from "../../../libs/core/application/locales/table/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import { FilterOperator } from "../../../libs/infrastructure/shared/Enums";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import UID from "../../../libs/infrastructure/shared/UID";
import type { FilterDataType, TableColumnProps } from "../../../libs/infrastructure/types";

const DEFAULT_PER_PAGE = 10;

/**
 * @example
 * ```html
 * <har-table [trackBy]="trackBy" [data]="orders" [columns]="columns" [cells]="{ status }" [(selections)]="selected" />
 * <ng-template #status let-order let-value="value">{{ value }}</ng-template>
 * ```
 */
@Component({
  selector: "har-table",
  imports: [
    HarCheckbox,
    HarFlex,
    HarIcon,
    HarPagination,
    HarTableActions,
    HarTableBody,
    HarTableColumnsPopup,
    HarTableFilterPopup,
    HarTableHeadCell,
    HarTableSearchCell,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "har-table scroll",
    "[class.is-striped]": "settings().isStriped",
    "[attr.aria-labelledby]": "title() ? titleId : null",
    "[attr.title]": "null",
  },
  template: `
    @if (hasHeader()) {
      <div class="header">
        @if (title() || description()) {
          <div class="title">
            @if (title()) {
              <h4 [id]="titleId">{{ title() }}</h4>
            }
            @if (description()) {
              <h5>{{ description() }}</h5>
            }
          </div>
        }

        @if (hasExtra() || hasTools() || actions() || settings().globalSearch) {
          <har-flex class="toolbar" flexWrap="wrap" alignItems="center" gap="var(--space-8)">
            @if (settings().globalSearch) {
              <label class="global-search">
                <svg harIcon="MagnifyingGlass"></svg>
                <input
                  #globalSearch
                  type="search"
                  [value]="globalText()"
                  [placeholder]="globalPlaceholder()"
                  [attr.aria-label]="globalPlaceholder()"
                  autocomplete="off"
                  (input)="handleGlobalSearch(globalSearch.value)"
                />
                @if (globalText()) {
                  <button
                    type="button"
                    class="search-clear"
                    [attr.aria-label]="t('Table.Search.Clear')"
                    (click)="handleGlobalSearch(''); globalSearch.focus()"
                  >
                    <svg harIcon="X"></svg>
                  </button>
                }
              </label>
            }

            @if (hasExtra()) {
              <har-flex class="toolbar-start" flexWrap="wrap" alignItems="center" gap="var(--space-8)"
                ><ng-container [ngTemplateOutlet]="CONTENT.Template(extra())" />{{ CONTENT.Text(extra()) }}</har-flex
              >
              @if (hasTools() || actions()) {
                <span class="toolbar-divider" aria-hidden="true"></span>
              }
            }

            @if (hasTools() || actions()) {
              <har-flex class="toolbar-end" flexWrap="wrap" alignItems="center" gap="var(--space-8)">
                @if (hasTools()) {
                  <div class="tool-buttons">
                    @if (settings().isSearchable) {
                      <button
                        type="button"
                        class="tool-button"
                        [attr.aria-label]="t('Table.Search.Column.Toggle')"
                        [title]="t('Table.Search.Column.Toggle')"
                        [attr.aria-expanded]="searchOpen()"
                        (click)="searchOpen.set(!searchOpen())"
                      >
                        <svg harIcon="MagnifyingGlass"></svg>
                        @if (searchCount() > 0) {
                          <span class="count" aria-hidden="true">{{ searchCount() }}</span>
                        }
                      </button>
                    }

                    @if (hasColumnManager()) {
                      <span>
                        <button
                          #columnsButton
                          type="button"
                          class="tool-button"
                          [class.has-hidden]="hasHiddenColumn()"
                          [attr.aria-label]="t('Table.Header.Extra.ColumnManager.Button.Text')"
                          [title]="t('Table.Header.Extra.ColumnManager.Button.Text')"
                          aria-haspopup="dialog"
                          [attr.aria-expanded]="columnsPopup() !== null"
                          (click)="handleColumnsPopup($event)"
                        >
                          <svg harIcon="Columns"></svg>
                        </button>
                      </span>
                    }
                  </div>
                }

                @if (hasTools() && actions()) {
                  <span class="toolbar-divider" aria-hidden="true"></span>
                }

                @if (tableActions(); as actions) {
                  <har-table-actions
                    [actions]="actions"
                    [locale]="settings().locale"
                    [t]="t"
                    (created)="scheduleValidation()"
                  />
                }
              </har-flex>
            }
          </har-flex>
        }
      </div>
    }

    <div #content class="content" [style.max-height]="maxHeight()" (scroll)="handleScroll()">
      <table #table>
        <thead>
          @if (columnGroups(); as groups) {
            <tr class="column-groups">
              @if (reorderable()) {
                <th class="dnd-col sticky sticky-left" data-sticky-position="left" aria-hidden="true"></th>
              }
              @if (hasSelection()) {
                <th class="selection-col sticky sticky-left" data-sticky-position="left" aria-hidden="true"></th>
              }
              @if (hasSubrowColumn()) {
                <th class="subrow-col sticky sticky-left" data-sticky-position="left" aria-hidden="true"></th>
              }
              @for (segment of groups; track segment.key) {
                <th
                  class="column-group"
                  [class]="segment.color ? 'color-' + segment.color : ''"
                  [class.has-title]="segment.title"
                  [class.is-empty]="!segment.title"
                  [class.align-left]="segment.align === 'left'"
                  [class.align-center]="segment.align === 'center'"
                  [class.align-right]="segment.align === 'right'"
                  [attr.colspan]="segment.colSpan"
                  scope="colgroup"
                >
                  @if (segment.title) {
                    <span class="column-group-title">{{ segment.title }}</span>
                  }
                </th>
              }
            </tr>
          }

          <tr>
            @if (reorderable()) {
              <th class="dnd-col sticky sticky-left" data-sticky-position="left" style="bottom: 0"></th>
            }
            @if (hasSelection()) {
              <th class="selection-col sticky sticky-left" data-sticky-position="left" style="bottom: 0">
                <har-checkbox
                  variant="filled"
                  color="primary"
                  [checked]="selectionState() === 'all'"
                  [indeterminate]="selectionState() === 'some'"
                  (checkedChange)="handleSelectAll($event)"
                />
              </th>
            }
            @if (hasSubrowColumn()) {
              <th class="subrow-col sticky sticky-left" data-sticky-position="left" style="bottom: 0"></th>
            }
            @for (head of heads(); track head.id) {
              <th
                harTableHeadCell
                [column]="head.column"
                [direction]="head.direction"
                [sortable]="head.sortable"
                [filterable]="head.filterable"
                [filterActive]="head.filterActive"
                [t]="t"
                (sorted)="handleSort(head.column, head.direction)"
                (filtered)="handleFilterOpen(head.column, $event)"
              ></th>
            }
          </tr>

          @if (settings().isSearchable) {
            <!-- Kapalı arama satırındaki alanlar klavyeyle ve ekran okuyucuyla erişilemez olur -->
            <tr class="search-row" [class.is-open]="searchOpen()" [attr.inert]="searchOpen() ? null : ''">
              @if (reorderable()) {
                <th class="dnd-col sticky sticky-left" data-sticky-position="left"></th>
              }
              @if (hasSelection()) {
                <th class="selection-col sticky sticky-left" data-sticky-position="left"></th>
              }
              @if (hasSubrowColumn()) {
                <th class="subrow-col sticky sticky-left" data-sticky-position="left"></th>
              }
              @for (head of heads(); track head.id) {
                <th
                  harTableSearchCell
                  [column]="head.column"
                  [config]="settings()"
                  [search]="search"
                  [open]="searchOpen()"
                  [t]="t"
                  (filtered)="handleFilterOpen(head.column, $event)"
                  (focused)="handleScroll()"
                ></th>
              }
            </tr>
          }
        </thead>

        <tbody
          harTableBody
          [rows]="rows()"
          [columns]="visibleColumns()"
          [config]="settings()"
          [columnNumber]="columnNumber()"
          [openRows]="openRows()"
          [hasSelection]="hasSelection()"
          [reorderable]="reorderable()"
          [clickable]="rowClickable()"
          [trackBy]="trackBy()"
          [isSelected]="isSelected()"
          [selectionDisabled]="selectionDisabled()"
          [rowBackgroundColor]="rowBackgroundColor()"
          [cells]="cells()"
          [subrow]="subrow()"
          [t]="t"
          (selected)="handleSelect($event.item, $event.selected)"
          (toggled)="handleToggle($event)"
          (edited)="rowEdit.emit($event)"
          (rowClicked)="rowClick.emit($event)"
          (reordered)="handleReorder($event)"
        ></tbody>
      </table>
    </div>

    <har-table-filter
      [filter]="filter()"
      [config]="settings()"
      [search]="search"
      [content]="content"
      [t]="t"
      (closed)="filter.set(null)"
    />

    @if (hasColumnManager()) {
      <har-table-columns
        [coordinate]="columnsPopup()"
        [columns]="orderedColumns()"
        [visibility]="visibility()"
        [pdf]="pdf()"
        [config]="settings()"
        [content]="content"
        [trigger]="_columnsButton()?.nativeElement"
        [t]="t"
        (closed)="columnsPopup.set(null)"
        (visibilityChange)="handleVisibilityChange($event)"
        (orderChange)="handleOrderChange($event)"
        (pdfChange)="handlePdfChange($event)"
      />
    }

    <div class="footer">
      @if (pagination()) {
        <nav
          harPagination
          [totalRecords]="totalRecords()"
          [currentPage]="currentPage()"
          [perPage]="perPage()"
          [locale]="settings().locale"
          [showFirstLast]="false"
          (pageChange)="handlePage($event.page, $event.perPage)"
        ></nav>
      } @else {
        <span>{{
          t("Table.Pagination.Information.Text", totalRecords() === 0 ? 0 : 1, totalRecords(), totalRecords())
        }}</span>
      }
    </div>
  `,
})
export class HarTable<T extends object> {
  /** Satırın kararlı anahtarı. Seçim, düzenleme ve alt satırlar için verilmelidir. */
  readonly trackBy = input<IProps<T>["trackBy"]>();
  readonly title = input<IProps<T>["title"]>();
  readonly description = input<IProps<T>["description"]>();
  /** Araç çubuğunun sol bölümü. */
  readonly extra = input<IProps<T>["extra"]>();
  readonly data = input.required<IProps<T>["data"]>();
  readonly columns = input.required<IProps<T>["columns"]>();
  /** Sütun anahtarına göre hücre şablonları. */
  readonly cells = input<IProps<T>["cells"]>();
  /** Açılan satırın içeriği: `<ng-template let-item let-items="items">`. */
  readonly subrow = input<IProps<T>["subrow"]>();
  readonly actions = input<IProps<T>["actions"]>();
  readonly rowBackgroundColor = input<IProps<T>["rowBackgroundColor"]>();
  /** Seçili satırlar. Verilince (`[(selections)]`) seçim sütunu görünür. */
  readonly selections = input<IProps<T>["selections"]>();
  readonly selectionDisabled = input<IProps<T>["selectionDisabled"]>();
  readonly pagination = input<IProps<T>["pagination"]>();
  readonly config = input<IProps<T>["config"]>();
  /** Satırlar sürüklenerek sıralanır; yeni sıra `(reorder)` ile bildirilir. */
  readonly reorderable = input(false, { transform: booleanAttribute });
  /** Satırlar tıklanabilir ve klavyeyle odaklanabilir olur; `(rowClick)` ile dinlenir. */
  readonly rowClickable = input(false, { transform: booleanAttribute });
  readonly selectionsChange = output<T[]>();
  /** Sunucu modunda sıralama değişince ve ilk açılışta çalışır. */
  readonly sortedParams = output<ITableSort<T>>();
  /** Sunucu modunda arama ya da filtre değişince ve ilk açılışta çalışır. */
  readonly searchedParams = output<ITableSearch>();
  readonly pdfColumnsChange = output<string[]>();
  /** `editable` sütunlarda değer değişince satırın yeni halini verir. */
  readonly rowEdit = output<ITableRowEdit<T>>();
  readonly reorder = output<T[]>();
  /** Satırdaki kontroller (seçim, açma, düzenleme, bağlantı, düğme) bu olayı çalıştırmaz. */
  readonly rowClick = output<ITableRowClick<T>>();

  // refs
  private readonly _wrapper = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _injector = inject(Injector);
  private readonly _content = viewChild.required<ElementRef<HTMLElement>>("content");
  private readonly _table = viewChild.required<ElementRef<HTMLTableElement>>("table");
  protected readonly _columnsButton = viewChild<ElementRef<HTMLButtonElement>>("columnsButton");
  private _previousData: T[] | undefined;

  // states
  protected readonly columnNumber = signal(0);
  protected readonly sort = signal<Sort<T>[]>([]);
  protected readonly currentPage = linkedSignal<number | undefined, number>({
    source: () => this.pagination()?.currentPage,
    computation: (page, previous) => page || previous?.value || 1,
  });
  protected readonly perPage = linkedSignal<number | undefined, number>({
    source: () => this.pagination()?.perPage,
    computation: (perPage, previous) => perPage || previous?.value || DEFAULT_PER_PAGE,
  });
  // Alt satırlar kendiliğinden açılacaksa her yeni veride açılır
  protected readonly openRows = linkedSignal<T[] | null, Record<string, boolean>>({
    source: () => (this.settings().subrow?.openAutomatically ? this.data() : null),
    computation: (data, previous) =>
      data
        ? untracked(() =>
            OpenAllSubrows(data, {
              trackBy: this.trackBy(),
              selector: this.settings().subrow?.selector ?? "subitems",
            }),
          )
        : (previous?.value ?? {}),
  });
  // states -> Search
  protected readonly searchOpen = signal(false);
  protected readonly globalText = signal("");
  protected readonly filter = signal<ITableFilter<T> | null>(null);
  // states -> Columns
  protected readonly columnsPopup = signal<{ x: number; y: number } | null>(null);
  protected readonly visibility = signal<Record<string, boolean>>({});
  private readonly order = signal<string[]>([]);
  protected readonly pdf = signal<Record<string, boolean>>({});

  // hooks
  protected readonly titleId = UID.Next("har-table");
  protected readonly t = useTranslation<ITableLocale>(() => this.settings().locale, {
    tr: TableTR,
    en: TableEN,
  }).t;
  protected readonly search = useTableSearch({
    isServerSide: () => Boolean(this.settings().isServerSide),
    onFirstPage: () => this.pagination()?.onChange?.(1, this.perPage()),
    onResetPage: () => this.currentPage.set(1),
    onServerSearch: (params, operator) => {
      const optionCounts = Object.fromEntries(
        this.columns().map((column) => [String(ExtractKey<T>(column.key)), column.filters?.length ?? 0]),
      );
      this.searchedParams.emit({ params, query: BuildSearchQuery(params, optionCounts), operator });
    },
  });

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly settings = computed<TableSettings<T>>(() => {
    const { locale, ...config } = this.config() ?? {};
    return { ...config, locale: locale === undefined ? undefined : String(locale) };
  });
  protected readonly maxHeight = computed(() => STYLE.ToLength(this.settings().scroll?.maxHeight));
  protected readonly hasSelection = computed(() => this.selections() !== undefined);
  private readonly selectedRows = computed(() => this.selections() ?? []);
  protected readonly hasSubrowColumn = computed(() => {
    const { button, selector = "subitems" } = this.settings().subrow ?? {};
    return Boolean(button) && this.data().some((item) => selector in item);
  });
  protected readonly hasColumnManager = computed(() => this.settings().columnManagement?.enabled !== false);
  protected readonly hasTools = computed(() => Boolean(this.settings().isSearchable) || this.hasColumnManager());
  protected readonly hasExtra = computed(() => !CONTENT.IsEmpty(this.extra()));
  protected readonly hasHeader = computed(() =>
    Boolean(
      this.title() ||
        this.description() ||
        this.hasExtra() ||
        this.actions() ||
        this.settings().globalSearch ||
        this.settings().isSearchable,
    ),
  );
  protected readonly globalPlaceholder = computed(() => {
    const { globalSearch } = this.settings();
    return (typeof globalSearch === "object" && globalSearch.placeholder) || this.t("Table.Search.Global.Placeholder");
  });
  protected readonly searchCount = computed(() => CountActiveSearches(this.search.params(), VALUELESS_OPERATORS));

  // variables -> Columns
  private readonly storageKey = computed(() => this.settings().columnManagement?.storageKey);
  protected readonly hasHiddenColumn = computed(() => Object.values(this.visibility()).includes(false));
  // Kaydedilen sırada olmayan (yeni eklenmiş) sütunlar sona eklenir
  protected readonly orderedColumns = computed(() => {
    if (this.order().length === 0) return this.columns();

    const remaining = new Map(this.columns().map((column, index) => [GetColumnId(column, index), column]));
    const known = this.order().flatMap((id) => {
      const column = remaining.get(id);
      remaining.delete(id);
      return column ? [column] : [];
    });

    return [...known, ...remaining.values()];
  });
  protected readonly visibleColumns = computed(() =>
    this.orderedColumns().map((column, index) => {
      const isShow = this.visibility()[GetColumnId(column, index)];
      return isShow === undefined ? column : { ...column, isShow };
    }),
  );
  protected readonly columnGroups = computed(() => BuildColumnGroups(this.visibleColumns()));
  protected readonly heads = computed(() =>
    this.visibleColumns().flatMap((column, index) => {
      if (column.isShow === false) return [];

      const key = ExtractKey<T>(column.key);
      return [
        {
          id: GetColumnId(column, index),
          column,
          direction: this.sort().find((entry) => entry.key === key)?.direction ?? null,
          sortable: Boolean(this.settings().isProperties && (column.config?.isProperties ?? true) && column.key),
          filterable:
            Boolean(this.settings().isSearchable && column.key) &&
            !["date", "datetime-local"].includes(column.filterDataType ?? ""),
          filterActive: this.isFilterActive(column),
        },
      ];
    }),
  );
  private readonly pdfColumns = computed(() =>
    this.orderedColumns().flatMap((column, index) => {
      const id = GetColumnId(column, index);
      return (this.pdf()[id] ?? column.pdfExport ?? true) ? [id] : [];
    }),
  );
  protected readonly tableActions = computed(() => {
    const actions = this.actions();
    const exportAction = actions?.export;
    if (!exportAction) return actions;

    return {
      ...actions,
      export: { ...exportAction, onClick: () => exportAction.onClick({ pdfColumns: this.pdfColumns() }) },
    };
  });

  // variables -> Rows
  // Genel arama görünen sütunların değerlerinde yapılır; sunucu modunda onChange'e bırakılır
  private readonly globalSearchData = computed(() => {
    if (this.settings().isServerSide || !this.globalText().trim()) return this.data();

    return this.data().filter((item) =>
      MatchesGlobalSearch(
        this.visibleColumns().map((column) => GetColumnValue(item, column.key)),
        this.globalText(),
        this.settings().locale,
      ),
    );
  });
  private readonly query = useTableQuery<T>({
    data: this.globalSearchData,
    columns: this.visibleColumns,
    search: this.search.params,
    sort: this.sort,
    isServerSide: () => Boolean(this.settings().isServerSide),
    pagination: this.pagination,
    currentPage: this.currentPage,
    perPage: this.perPage,
  });
  protected readonly rows = this.query.rows;
  protected readonly totalRecords = this.query.totalRecords;
  private readonly selectedKeys = computed(() => new Set(this.selectedRows().map((item) => this.getRowKey(item))));
  protected readonly isSelected = computed(() => {
    const keys = this.selectedKeys();
    return (item: T) => keys.has(this.getRowKey(item));
  });
  protected readonly selectionState = computed(() =>
    getTableSelectionState(this.rows(), this.selectedRows(), {
      trackBy: (item) => this.getRowKey(item),
      isDisabled: this.selectionDisabled(),
    }),
  );

  // hooks -> Rows
  protected readonly handleScroll = useStickyColumns(
    () => this._content().nativeElement,
    () => [
      this.heads().length,
      this.rows().length,
      this.currentPage(),
      this.perPage(),
      this.columnGroups(),
      this.reorderable(),
      this.openRows(),
    ],
  );

  constructor() {
    // effects
    // Kaydedilen sütun ayarları tarayıcıda, ilk çizimden sonra okunur
    afterRenderEffect(() => {
      const storageKey = this.storageKey();
      const title = this.title();
      this.visibility.set(LoadColumnVisibility(GetColumnStorageKey(storageKey, title)));
      this.order.set(LoadColumnOrder(GetColumnOrderStorageKey(storageKey, title)));
      this.pdf.set(LoadColumnPdf(GetColumnPdfStorageKey(storageKey, title)));
    });

    const pdfSignature = computed(() => this.pdfColumns().join("\0"));
    afterRenderEffect(() => {
      pdfSignature();
      untracked(() => this.pdfColumnsChange.emit(this.pdfColumns()));
    });

    // Sütunlar değişince ekrana sığanlar sayılır; tek hücrelik alt satır o kadar yer kaplar
    afterRenderEffect(() => {
      this.visibleColumns();
      untracked(() => this.measureColumns());
    });

    afterNextRender(() => {
      if (this.settings().isServerSide) this.emitSort();
      this.notifyValidation();
    });

    // Silinen satır seçimde kalmasın, düzenlenen satırın yeni hali seçilsin. Sunucu modunda veri tek sayfadır
    effect(() => {
      const data = this.data();
      untracked(() => {
        const previous = this._previousData;
        this._previousData = data;
        if (previous && previous !== data) this.syncSelections(data, previous);
      });
    });
  }

  // methods
  /** Tablonun `<table>` elemanı. */
  get table(): HTMLTableElement {
    return this._table().nativeElement;
  }

  /** Tüm arama ve filtreleri temizler. */
  filterCleaner() {
    this.search.clearAll();
    this.filter.set(null);
    this.globalText.set("");
    this.currentPage.set(1);
    this.pagination()?.onChange?.(1, this.perPage());
  }

  // trackBy verilmemişse satır, verideki yeriyle tanınır
  private getRowKey(item: T) {
    return this.trackBy()?.(item) ?? String(this.data().indexOf(item));
  }

  // Huni yalnız filtre menüsünden gelen bir koşul varken vurgulanır; düz metin araması sayılmaz
  private isFilterActive(column: TableColumnProps<T>) {
    const param = this.search.params()?.[String(ExtractKey<T>(column.key))];
    if (!param) return false;

    return (
      Array.isArray(param) ||
      typeof param.value === "object" ||
      param.operator !== FilterOperator.Contains ||
      Boolean(column.filters?.length)
    );
  }

  /** Denetlenecek satırları `useValidation` için anahtarlarıyla verir. */
  private notifyValidation() {
    const items = this.hasSelection() ? this.selectedRows() : this.data();
    this.settings().validation?.getChangeData?.(
      items.map((item) => ({ ...item, trackByValue: this.getRowKey(item) })),
    );
  }

  /** Üst bileşenin yeni değeri tabloya ulaşsın diye bir sonraki çizim beklenir. */
  protected scheduleValidation() {
    afterNextRender(() => this.notifyValidation(), { injector: this._injector });
  }

  private setSelections(items: T[]) {
    this.selectionsChange.emit(items);
    this.scheduleValidation();
  }

  private syncSelections(data: T[], previous: T[]) {
    const selections = this.selectedRows();
    if (this.settings().isServerSide || !this.trackBy() || selections.length === 0) return;

    const current = new Map(data.map((item) => [this.getRowKey(item), item]));
    const previousKeys = new Set(previous.map((item) => this.getRowKey(item)));
    const next = selections.flatMap((item) => {
      const key = this.getRowKey(item);
      const updated = current.get(key);
      return updated ? [updated] : previousKeys.has(key) ? [] : [item];
    });

    if (next.length !== selections.length || next.some((item, i) => item !== selections[i])) this.setSelections(next);
  }

  protected handleSelect(item: T, selected: boolean) {
    const key = this.getRowKey(item);
    const others = this.selectedRows().filter((entry) => this.getRowKey(entry) !== key);
    this.setSelections(selected ? [...others, item] : others);
  }

  // Kilitli satırların ve diğer sayfaların seçimine dokunulmaz
  protected handleSelectAll(selected: boolean) {
    const enabledRows = this.rows().filter((item) => !this.selectionDisabled()?.(item));
    const enabledKeys = new Set(enabledRows.map((item) => this.getRowKey(item)));

    this.setSelections(
      selected
        ? [...this.selectedRows(), ...enabledRows.filter((item) => !this.selectedKeys().has(this.getRowKey(item)))]
        : this.selectedRows().filter((item) => !enabledKeys.has(this.getRowKey(item))),
    );
  }

  protected handleToggle(key: string) {
    this.openRows.update((rows) => ({ ...rows, [key]: !rows[key] }));
  }

  protected handleReorder(rows: T[]) {
    this.reorder.emit(MergeVisibleOrder(this.data(), this.rows(), rows));
  }

  protected handleSort(column: TableColumnProps<T>, direction: "asc" | "desc" | null) {
    const key = ExtractKey<T>(column.key);
    const next = NextSortDirection(direction);
    // Tek sütunlu sıralama: yeni sütun seçilince önceki sıralama bırakılır
    this.sort.set(next && key !== null ? [{ key, direction: next }] : []);
    if (this.settings().isServerSide) this.emitSort();
  }

  private emitSort() {
    const params = this.sort();
    const query = new URLSearchParams(params.map(({ key, direction }) => [String(key), direction ?? ""]));
    this.sortedParams.emit({ params, query: query.toString() });
  }

  protected handlePage(page: number, perPage: number) {
    this.currentPage.set(page);
    this.perPage.set(perPage);
    this.pagination()?.onChange?.(page, perPage);
  }

  protected handleGlobalSearch(text: string) {
    const { globalSearch, isServerSide } = this.settings();
    this.globalText.set(text);
    this.currentPage.set(1);
    if (isServerSide) this.pagination()?.onChange?.(1, this.perPage());
    if (typeof globalSearch === "object") globalSearch.onChange?.(text);
  }

  protected handleFilterOpen(column: TableColumnProps<T>, trigger: HTMLElement) {
    const [first] = this.data();
    const firstValue = first ? GetColumnValue(first, column.key) : undefined;
    const dataType = column.filterDataType ?? (firstValue == null ? "string" : (typeof firstValue as FilterDataType));

    this.filter.set({
      column,
      trigger,
      // Hazır seçenekleri olan sütunda menü metin koşulu yerine seçim listesi gösterir
      dataType: column.filters?.length && column.filterDataType !== "boolean" ? "object" : dataType,
      ...PlaceTablePopup(trigger.getBoundingClientRect(), FILTER_POPUP_WIDTH),
    });
    this.handleScroll();
  }

  protected handleColumnsPopup(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();

    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.columnsPopup.update((popup) => (popup ? null : PlaceTablePopup(rect, COLUMNS_POPUP_WIDTH)));
  }

  protected handleVisibilityChange(next: Record<string, boolean>) {
    this.visibility.set(next);
    SaveColumnVisibility(GetColumnStorageKey(this.storageKey(), this.title()), next);
  }

  protected handleOrderChange(next: string[]) {
    this.order.set(next);
    SaveColumnOrder(GetColumnOrderStorageKey(this.storageKey(), this.title()), next);
  }

  protected handlePdfChange(next: Record<string, boolean>) {
    this.pdf.set(next);
    SaveColumnPdf(GetColumnPdfStorageKey(this.storageKey(), this.title()), next);
  }

  private measureColumns() {
    const { right } = this._wrapper.getBoundingClientRect();
    const heads = [...this._wrapper.querySelectorAll("thead > tr > th")];
    this.columnNumber.set(heads.filter((head) => head.getBoundingClientRect().left < right).length - 1);
  }
}
