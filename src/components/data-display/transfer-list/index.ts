import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
} from "@angular/core";
import type IProps from "./IProps";
import type { ITransferListTransfer, TransferListAction, TransferListActionName } from "./IProps";
import "../../../assets/css/components/data-display/transfer-list/styles.css";
import { HarTransferListPanel } from "./Panel";
import {
  buildTree,
  getActiveSelection,
  getEnabledKeys,
  getSideNodes,
  toggleKeys,
  toItems,
  transferKeys,
} from "./helpers";
import type { TransferListDirection, TransferListKey, TransferListSide } from "./helpers";
import { HarButton } from "../../form/button";
import { HarIcon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ITransferListLocale from "../../../libs/core/application/locales/transfer-list/ITransferListLocale";
import TransferListEN from "../../../libs/core/application/locales/transfer-list/en";
import TransferListTR from "../../../libs/core/application/locales/transfer-list/tr";

const ACTIONS = [
  { name: "moveRight", direction: "right", all: false, icon: "CaretRight", label: "TransferList.Action.MoveRight" },
  {
    name: "moveAllRight",
    direction: "right",
    all: true,
    icon: "CaretDoubleRight",
    label: "TransferList.Action.MoveAllRight",
  },
  { name: "moveLeft", direction: "left", all: false, icon: "CaretLeft", label: "TransferList.Action.MoveLeft" },
  {
    name: "moveAllLeft",
    direction: "left",
    all: true,
    icon: "CaretDoubleLeft",
    label: "TransferList.Action.MoveAllLeft",
  },
] as const satisfies readonly { name: TransferListActionName; [key: string]: unknown }[];

const SIDES = ["source", "target"] as const;

/**
 * @example
 * ```html
 * <har-transfer-list [data]="units" [itemKey]="itemKey" [renderItem]="item" [(value)]="selected" />
 * <ng-template #item let-unit>{{ unit.title }}</ng-template>
 * ```
 */
@Component({
  selector: "har-transfer-list",
  imports: [HarButton, HarIcon, HarTransferListPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-transfer-list", "[class.is-disabled]": "disabled()" },
  template: `
    <div class="layout">
      @for (side of SIDES; track side) {
        <div
          harTransferListPanel
          [side]="side"
          [nodes]="nodes()[side]"
          [selected]="selection()[side]"
          [t]="t"
          [locale]="locale()"
          [renderItem]="renderItem()"
          [searchText]="searchText()"
          [config]="config()"
          [disabled]="disabled()"
          (toggled)="handleToggle(side, $event)"
        ></div>

        @if (side === "source" && actions().length > 0) {
          <div class="actions">
            @for (action of actions(); track action.name) {
              <ng-template #graphic><svg [harIcon]="action.icon" [size]="16"></svg></ng-template>
              <button
                harButton
                [variant]="action.look.variant ?? 'outlined'"
                [color]="action.look.color ?? 'gray'"
                [border]="action.look.border ?? { radius: '8' }"
                [size]="action.look.size"
                shape="square"
                [icon]="{ element: config()?.icons?.[action.name] ?? graphic }"
                [attr.aria-label]="action.look.label ?? t(action.label)"
                [disabled]="disabled() || getMovable(action.direction, action.all).length === 0"
                (click)="handleMove(action.direction, action.all)"
              ></button>
            }
          </div>
        }
      }
    </div>

    <div class="sr-only" aria-live="polite">
      @for (message of [announcement()]; track message.id) {
        <span>{{ message.text }}</span>
      }
    </div>
  `,
})
export class HarTransferList<T extends object> {
  readonly data = input.required<IProps<T>["data"]>();
  readonly itemKey = input.required<IProps<T>["itemKey"]>();
  readonly value = model<TransferListKey[]>();
  readonly renderItem = input<IProps<T>["renderItem"]>();
  readonly searchText = input<IProps<T>["searchText"]>();
  readonly itemDisabled = input<IProps<T>["itemDisabled"]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly config = input<IProps<T>["config"]>();
  /** Taşımadan sonra çalışır; taşınan öğeleri ve hedef panelin içeriğini de verir. */
  readonly transfer = output<ITransferListTransfer<T>>();

  // refs
  private readonly _transferList = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // states
  protected readonly selection = signal<Record<TransferListSide, ReadonlySet<TransferListKey>>>({
    source: new Set(),
    target: new Set(),
  });
  protected readonly announcement = signal({ id: 0, text: "" });

  // hooks
  private readonly _injector = inject(Injector);
  protected readonly locale = computed(() => String(this.config()?.locale ?? "tr"));
  protected readonly t = useTranslation<ITransferListLocale>(this.locale, { tr: TransferListTR, en: TransferListEN }).t;

  // variables
  protected readonly SIDES = SIDES;
  private readonly mode = computed(() => this.config()?.transferMode ?? "tree");
  private readonly tree = computed(() => buildTree(this.data(), this.itemKey(), this.itemDisabled()));
  protected readonly nodes = computed(() => {
    const keys = new Set(this.value());
    return {
      source: getSideNodes(this.tree(), keys, "source", this.mode()),
      target: getSideNodes(this.tree(), keys, "target", this.mode()),
    };
  });
  protected readonly actions = computed(() => {
    const options = this.config()?.action;
    return ACTIONS.filter(({ name }) => options?.[name] !== false).map((action) => {
      const option = options?.[action.name];
      return { ...action, look: (typeof option === "object" ? option : {}) as Exclude<TransferListAction, boolean> };
    });
  });

  // methods
  protected getMovable(direction: TransferListDirection, all: boolean) {
    const side = direction === "right" ? "source" : "target";
    return all ? getEnabledKeys(this.nodes()[side]) : getActiveSelection(this.nodes()[side], this.selection()[side]);
  }

  protected handleToggle(side: TransferListSide, keys: TransferListKey[]) {
    this.selection.update((selection) => ({ ...selection, [side]: toggleKeys(selection[side], keys) }));
  }

  // Taşıma sonrası düğme devre dışı kalınca odak kaybolur; klavye kullanıcısı aynı listeden (boşaldıysa karşısından) sürdürür
  private restoreFocus(from: TransferListSide) {
    const root = this._transferList;
    const active = document.activeElement;
    if (active && active !== document.body && !active.matches(":disabled")) return;

    const row =
      root.querySelector<HTMLElement>(`.panel.is-${from} [role="treeitem"][tabindex="0"]`) ??
      root.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]');
    row?.focus({ preventScroll: true });
  }

  protected handleMove(direction: TransferListDirection, all: boolean) {
    const moved = this.getMovable(direction, all);
    if (moved.length === 0) return;

    const value = transferKeys(this.value() ?? [], moved, direction);
    const side = direction === "right" ? "source" : "target";
    const items = toItems(getSideNodes(this.tree(), new Set(value), "target", this.mode()));

    this.selection.update((selection) => ({ ...selection, [side]: new Set<TransferListKey>() }));
    this.announcement.update(({ id }) => ({
      id: id + 1,
      text: this.t(direction === "right" ? "TransferList.Announce.Right" : "TransferList.Announce.Left", moved.length),
    }));
    this.value.set(value);
    this.transfer.emit({ value, direction, moved, items });
    afterNextRender({ read: () => this.restoreFocus(side) }, { injector: this._injector });
  }
}
