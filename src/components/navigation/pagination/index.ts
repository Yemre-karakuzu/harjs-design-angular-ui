import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import type { IPageChange } from "./IProps";
import "../../../assets/css/components/navigation/pagination/styles.css";
import { HarPaginationSize } from "./PageSize";
import { getPageSizeOptions, getPaginationRange, getRecordRange, optionFor, parsePageJump } from "./helpers";
import { HarButton } from "../../form/button";
import { HarInput } from "../../form/input/Input";
import { HarIcon } from "../../icons";
import { HarConfigService } from "../../../libs/core/application/contexts";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IPaginationLocale from "../../../libs/core/application/locales/pagination/IPaginationLocale";
import PaginationEN from "../../../libs/core/application/locales/pagination/en";
import PaginationTR from "../../../libs/core/application/locales/pagination/tr";
import type { Icons, Option } from "../../../libs/infrastructure/types";

@Component({
  selector: "nav[harPagination]",
  imports: [HarButton, HarIcon, HarInput, HarPaginationSize, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "har-pagination",
    "[class.is-loading]": "loading()",
    "[attr.aria-label]": "t('Pagination.Label')",
    "[attr.aria-busy]": "loading()",
  },
  template: `
    <ng-template
      #pager
      let-kind="kind"
      let-icon="icon"
      let-label="label"
      let-page="page"
      let-passive="passive"
    >
      <li [class]="kind" [class.passive]="passive">
        <ng-template #graphic><svg [harIcon]="toIcon(icon)" [size]="16" fill="currentColor"></svg></ng-template>
        <button
          harButton
          variant="borderless"
          color="gray"
          size="sm"
          shape="square"
          [disabled]="passive || loading()"
          [icon]="{ element: graphic }"
          [attr.aria-label]="label"
          [attr.aria-disabled]="passive || loading()"
          (click)="goTo(page)"
        ></button>
      </li>
    </ng-template>

    <div class="meta">
      <har-pagination-size
        [label]="t('Pagination.PerPage')"
        [value]="sizeOption()"
        [options]="sizeOptions()"
        [disabled]="loading()"
        (selectOption)="handlePageSize($event)"
      />
      @if (showTotal()) {
        <span class="total">{{
          totalRecords() === 0
            ? t("Pagination.NoResults")
            : t("Pagination.Total", records().start, records().end, totalRecords())
        }}</span>
      }
    </div>

    @if (totalPageCount() > 1) {
      <ul (keydown)="handlePagerKeyDown($event)">
        @for (item of leading(); track item.kind) {
          <ng-container [ngTemplateOutlet]="pager" [ngTemplateOutletContext]="item" />
        }

        @for (item of range(); track item.key) {
          @if (item.page === null) {
            <li [class]="item.key" aria-hidden="true"><span>…</span></li>
          } @else {
            @let current = item.page === activePage();
            <li class="page-number" [class.selection-page]="current">
              <button
                harButton
                [variant]="current ? 'filled' : 'borderless'"
                [color]="current ? 'primary' : 'gray'"
                size="sm"
                [disabled]="loading()"
                [attr.aria-label]="t(current ? 'Pagination.Page.Current' : 'Pagination.Page', item.page)"
                [attr.aria-current]="current ? 'page' : null"
                (click)="goTo(item.page)"
                >{{ item.page }}</button
              >
            </li>
          }
        }

        <li class="page-status" aria-hidden="true">
          <span>{{ activePage() }} / {{ totalPageCount() }}</span>
        </li>

        @for (item of trailing(); track item.kind) {
          <ng-container [ngTemplateOutlet]="pager" [ngTemplateOutletContext]="item" />
        }
      </ul>

      @if (showQuickJumper()) {
        <div class="quick-jumper">
          <span class="quick-jumper-label">{{ t("Pagination.GoTo") }}</span>
          <har-input
            size="sm"
            inputMode="numeric"
            autocomplete="off"
            [disabled]="loading()"
            [aria-label]="t('Pagination.GoTo')"
            [value]="jumpText()"
            (valueChange)="jumpText.set($event)"
            (keydown)="handleJumpKeyDown($event)"
            (focusout)="resetJump()"
          />
          <span class="quick-jumper-of">{{ t("Pagination.GoTo.Of", totalPageCount()) }}</span>
        </div>
      }
    }
  `,
})
export class HarPagination {
  readonly currentPage = model.required<IProps["currentPage"]>();
  readonly perPage = input<IProps["perPage"]>();
  readonly totalRecords = input.required<IProps["totalRecords"]>();
  readonly locale = input<IProps["locale"]>();
  readonly showTotal = input(true, { transform: booleanAttribute });
  readonly showQuickJumper = input(false, { transform: booleanAttribute });
  readonly showFirstLast = input(true, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });

  readonly perPageChange = output<number>();
  /** Sayfa ya da sayfa boyutu değişince ikisini birlikte verir; veri çekmek için uygundur. */
  readonly pageChange = output<IPageChange>();

  // hooks
  private readonly _config = inject(HarConfigService);
  protected readonly t = useTranslation<IPaginationLocale>(this.locale, { tr: PaginationTR, en: PaginationEN }).t;

  // states
  private readonly pageSize = linkedSignal(() => this.perPage() ?? this._config.config().perPage);
  protected readonly jumpText = signal("");

  // variables
  protected readonly totalPageCount = computed(() => Math.ceil(this.totalRecords() / this.pageSize()));
  protected readonly activePage = computed(() =>
    this.totalPageCount() === 0 ? 1 : Math.min(Math.max(this.currentPage() || 1, 1), this.totalPageCount()),
  );
  protected readonly records = computed(() =>
    getRecordRange(this.activePage(), this.pageSize(), this.totalRecords()),
  );
  protected readonly sizeOption = computed(() =>
    optionFor(this.pageSize(), this.t("Pagination.PerPage.All"), this.totalRecords()),
  );
  protected readonly sizeOptions = computed(() =>
    getPageSizeOptions(this.pageSize(), this.t("Pagination.PerPage.All"), this.totalRecords()),
  );
  /** Sayfa numaraları; `page` boşsa araya üç nokta konur. */
  protected readonly range = computed(() => {
    const tokens = getPaginationRange(this.activePage(), this.totalPageCount());
    return tokens.map((token, index) =>
      token === "ellipsis"
        ? { key: tokens[index - 1] === 1 ? "start-ellipsis" : "end-ellipsis", page: null }
        : { key: String(token), page: token },
    );
  });
  protected readonly leading = computed(() => {
    const page = this.activePage();
    const passive = page <= 1;
    return [
      { kind: "first", icon: "CaretDoubleLeft", label: this.t("Pagination.First"), page: 1, passive },
      { kind: "previous", icon: "CaretLeft", label: this.t("Pagination.Previous"), page: page - 1, passive },
    ].filter((item) => item.kind !== "first" || this.showFirstLast());
  });
  protected readonly trailing = computed(() => {
    const page = this.activePage();
    const count = this.totalPageCount();
    const passive = page >= count;
    return [
      { kind: "next", icon: "CaretRight", label: this.t("Pagination.Next"), page: page + 1, passive },
      { kind: "last", icon: "CaretDoubleRight", label: this.t("Pagination.Last"), page: count, passive },
    ].filter((item) => item.kind !== "last" || this.showFirstLast());
  });

  constructor() {
    // effects
    // Sayfa değişince atlama alanı yeni sayfayı gösterir
    effect(() => this.jumpText.set(String(this.activePage())));
  }

  // methods
  /** `ng-template` değişkenleri tipsiz geldiği için ikon adı burada tipine çevrilir. */
  protected toIcon(icon: unknown) {
    return icon as Icons;
  }

  private change(page: number) {
    this.currentPage.set(page);
    this.pageChange.emit({ page, perPage: this.pageSize() });
  }

  protected goTo(page: number) {
    // Yüklenirken ya da sayfa aralığının dışında işlem yapılmaz
    if (this.loading() || page < 1 || page > this.totalPageCount()) return;
    this.change(page);
  }

  protected resetJump() {
    this.jumpText.set(String(this.activePage()));
  }

  protected handlePageSize(option: Option) {
    this.pageSize.set(Number(option.value));
    this.perPageChange.emit(this.pageSize());
    // Boyut değişince eski sayfa numarası başka kayıtları gösterir; ilk sayfaya dönülür
    this.change(1);
  }

  protected handlePagerKeyDown(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (!(event.target instanceof HTMLButtonElement)) return;
    event.preventDefault();
    this.goTo(event.key === "ArrowLeft" ? this.activePage() - 1 : this.activePage() + 1);
  }

  protected handleJumpKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    const page = event.key === "Enter" ? parsePageJump(this.jumpText(), this.totalPageCount()) : null;
    if (page === null) this.resetJump();
    else this.goTo(page);
  }
}
