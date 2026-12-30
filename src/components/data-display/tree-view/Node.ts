import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  viewChild,
} from "@angular/core";
import type { OnInit, Signal } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import type { ITreeViewConfig, TreeViewSize } from "./IProps";
import type { TreeViewKey, TreeViewNode, TreeViewSummary } from "./helpers";
import { HarSpinner } from "../../feedback/spinner";
import { HarButton } from "../../form/button";
import { HarCheckbox } from "../../form/checkbox/Checkbox";
import { HarIcon } from "../../icons";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import UID from "../../../libs/infrastructure/shared/UID";
import type { Color, HarContent } from "../../../libs/infrastructure/types";

/** Bütün düğümlerin paylaştığı durum ve işleyiciler. */
export interface ITreeViewShared<T extends object> {
  renderItem: Signal<IProps<T>["renderItem"]>;
  size: Signal<TreeViewSize>;
  color: Signal<Color>;
  disabled: Signal<boolean>;
  checkbox: Signal<boolean>;
  animation: Signal<boolean>;
  icons: Signal<ITreeViewConfig["icons"]>;
  /** Ağaçta grup varsa uç öğeler de ok genişliği kadar içeride başlar. */
  hasGroup: Signal<boolean>;
  tabbableKey: Signal<TreeViewKey | undefined>;
  selected: Signal<ReadonlySet<TreeViewKey>>;
  summaries: Signal<ReadonlyMap<TreeViewKey, TreeViewSummary>>;
  status: Signal<ReadonlyMap<TreeViewKey, "loading" | "error">>;
  texts: Signal<{ groupEmpty: HarContent; loadError: string; retry: string }>;
  isExpanded: (key: TreeViewKey) => boolean;
  rows: Map<TreeViewKey, HTMLElement>;
  onClick: (event: MouseEvent, node: TreeViewNode<T>) => void;
  onKeyDown: (event: KeyboardEvent, node: TreeViewNode<T>) => void;
  onFocus: (key: TreeViewKey) => void;
  onExpand: (node: TreeViewNode<T>) => void;
  onCheck: (node: TreeViewNode<T>) => void;
  onRetry: (node: TreeViewNode<T>) => void;
}

const ICON_SIZE = { xs: 12, sm: 16, md: 16, lg: 20 } as const;
const CHECKBOX_SIZE = { xs: "xs", sm: "xs", md: "sm", lg: "md" } as const;

@Component({
  selector: "div[harTreeViewNode]",
  imports: [HarButton, HarCheckbox, HarIcon, HarSpinner, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "node", role: "none", "[style.--_level]": "level()" },
  template: `
    <div
      #item
      class="item"
      [class.is-expanded]="open()"
      [class.is-disabled]="isDisabled()"
      role="treeitem"
      [attr.aria-level]="level() + 1"
      [attr.aria-posinset]="index() + 1"
      [attr.aria-setsize]="siblings()"
      [attr.aria-expanded]="node().group ? open() : null"
      [attr.aria-owns]="open() ? subitemsId : null"
      [attr.aria-busy]="loading() || null"
      [attr.aria-checked]="shared().checkbox() ? (partial() ? 'mixed' : selected()) : null"
      [attr.aria-selected]="shared().checkbox() ? null : selected()"
      [attr.aria-disabled]="isDisabled() || null"
      [attr.tabindex]="node().key === shared().tabbableKey() ? 0 : -1"
      (click)="shared().onClick($event, node())"
      (focus)="shared().onFocus(node().key)"
      (keydown)="shared().onKeyDown($event, node())"
    >
      @if (node().group) {
        <span
          class="expander"
          [class.is-rotating]="!shared().icons()?.collapse && !loading()"
          aria-hidden="true"
          (click)="handleExpand($event)"
        >
          @if (loading()) {
            <har-spinner size="xs" label="" />
          } @else if ((open() && shared().icons()?.collapse) || shared().icons()?.expand; as icon) {
            <ng-container [ngTemplateOutlet]="CONTENT.Template(icon)" />
            @if (CONTENT.IconName(icon); as name) {
              <svg [harIcon]="name"></svg>
            }
          } @else {
            <svg harIcon="CaretRight" [size]="iconSize()"></svg>
          }
        </span>
      } @else if (shared().hasGroup()) {
        <span class="expander-space" aria-hidden="true"></span>
      }

      <!-- Durumu satırın kendisi (aria-checked) bildirir; kutu yalnız görünümdür -->
      @if (shared().checkbox()) {
        <span class="check" aria-hidden="true" (click)="handleCheck($event)">
          <har-checkbox
            [size]="checkboxSize()"
            [color]="shared().color()"
            [checked]="selected()"
            [indeterminate]="partial()"
            [disabled]="isDisabled()"
            [focusable]="false"
          />
        </span>
      }

      <div class="content">
        @let content = CONTENT.Render(shared().renderItem(), node().item, info());
        <ng-container
          [ngTemplateOutlet]="CONTENT.Template(content)"
          [ngTemplateOutletContext]="CONTENT.Scope(node().item, info())"
        />{{ CONTENT.Text(content) }}
      </div>
    </div>

    @if ((shared().animation() && opened()) || open()) {
      <div
        [id]="subitemsId"
        class="subitems"
        [class.is-open]="open()"
        [class.is-entering]="shared().animation() && !_openedOnMount"
        role="group"
      >
        <div class="subitems-body" role="none">
          @for (child of node().children; track child.key) {
            <div
              harTreeViewNode
              [node]="child"
              [level]="level() + 1"
              [index]="$index"
              [siblings]="node().children.length"
              [shared]="shared()"
            ></div>
          }

          @if (failed()) {
            <div class="message is-error">
              {{ shared().texts().loadError }}
              <button harButton variant="borderless" color="red" size="xs" (click)="shared().onRetry(node())">{{
                shared().texts().retry
              }}</button>
            </div>
          } @else if (node().children.length === 0 && !node().lazy) {
            <div class="message">
              <ng-container [ngTemplateOutlet]="CONTENT.Template(shared().texts().groupEmpty)" />{{
                CONTENT.Text(shared().texts().groupEmpty)
              }}
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class HarTreeViewNode<T extends object> implements OnInit {
  readonly node = input.required<TreeViewNode<T>>();
  readonly level = input.required<number>();
  readonly index = input.required<number>();
  readonly siblings = input.required<number>();
  readonly shared = input.required<ITreeViewShared<T>>();

  // refs
  private readonly _item = viewChild.required<ElementRef<HTMLElement>>("item");
  /** İlk çizimde zaten açık olan grup animasyonsuz görünür. */
  protected _openedOnMount = false;

  // hooks
  protected readonly subitemsId = UID.Next("har-tree-view");

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly loading = computed(() => this.shared().status().get(this.node().key) === "loading");
  protected readonly failed = computed(() => this.shared().status().get(this.node().key) === "error");
  /** Yüklenmemiş grup, alt öğeleri (ya da hata mesajı) gelene kadar kapalı görünür. */
  protected readonly open = computed(() => {
    const { group, lazy, key } = this.node();
    return group && this.shared().isExpanded(key) && (!lazy || this.failed());
  });
  /** Kapanma animasyonu için bir kez açılan grubun içeriği DOM'da kalır. */
  protected readonly opened = linkedSignal<boolean, boolean>({
    source: this.open,
    computation: (open, previous) => open || (previous?.value ?? false),
  });
  private readonly summary = computed(() => this.shared().summaries().get(this.node().key));
  protected readonly isDisabled = computed(() => this.shared().disabled() || this.node().disabled);
  protected readonly selected = computed(() =>
    this.shared().checkbox() ? this.summary()?.state === "all" : this.shared().selected().has(this.node().key),
  );
  protected readonly partial = computed(() => this.shared().checkbox() && this.summary()?.state === "some");
  protected readonly iconSize = computed(() => ICON_SIZE[this.shared().size()]);
  protected readonly checkboxSize = computed(() => CHECKBOX_SIZE[this.shared().size()]);
  protected readonly info = computed(() => ({
    index: this.index(),
    level: this.level(),
    group: this.node().group,
    expanded: this.open(),
    loading: this.loading(),
    disabled: this.isDisabled(),
    selected: this.selected(),
    indeterminate: this.partial(),
    selectedCount: this.summary()?.selected ?? 0,
    totalCount: this.summary()?.total ?? 0,
    parents: this.node().parents,
  }));

  constructor() {
    const destroyRef = inject(DestroyRef);

    // effects
    // Ağaç, ok tuşlarıyla odaklayacağı satırı anahtarından bulur
    afterNextRender(() => {
      const { rows } = this.shared();
      const { key } = this.node();
      const item = this._item().nativeElement;

      rows.set(key, item);
      destroyRef.onDestroy(() => {
        if (rows.get(key) === item) rows.delete(key);
      });
    });
  }

  ngOnInit() {
    this._openedOnMount = this.open();
  }

  // methods
  protected handleExpand(event: MouseEvent) {
    event.stopPropagation();
    this.shared().onExpand(this.node());
  }

  protected handleCheck(event: MouseEvent) {
    event.stopPropagation();
    this.shared().onCheck(this.node());
  }
}
