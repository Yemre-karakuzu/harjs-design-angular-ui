import {
  Directive,
  ElementRef,
  InjectionToken,
  afterNextRender,
  booleanAttribute,
  computed,
  input,
  signal,
  viewChild,
} from "@angular/core";
import type { Signal } from "@angular/core";
import type IProps from "../IProps";
import { HarControl } from "../../../../libs/core/application/hooks/HarControl";
import useValidationScroll from "../../../../libs/core/application/hooks/useValidationScroll";

/** Grubun içindeki kutulara ve radyolara geçen ortak ayarlar; elemanın kendi değeri önceliklidir. */
export interface IControlGroup {
  defaults: Signal<Pick<IProps, "variant" | "color" | "size" | "border" | "upperCase">>;
  isInvalid: Signal<boolean>;
  isGroupDisabled: Signal<boolean>;
  /** `columns` verilince her elemanın kapladığı genişlik. */
  itemFlex: Signal<string | null>;
}

export const HAR_CONTROL_GROUP = new InjectionToken<IControlGroup>("HAR_CONTROL_GROUP");

/** har-checkbox-group ve har-radio-group'un ortak yerleşimi ve ayarları. */
@Directive()
export abstract class HarControlGroup<T> extends HarControl<T> implements IControlGroup {
  readonly title = input<string>();
  readonly columns = input<number>();
  readonly orientation = input<"horizontal" | "vertical">();
  readonly validation = input<IProps["validation"]>();
  readonly variant = input<IProps["variant"]>();
  readonly color = input<IProps["color"]>();
  readonly size = input<IProps["size"]>();
  readonly border = input<IProps["border"]>();
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Grubun içine konabilen elemanların adları ve yanlış içerikte gösterilen metin. */
  protected abstract readonly ALLOWED: string[];
  protected abstract readonly ERROR: string;

  // refs
  private readonly _items = viewChild("items", { read: ElementRef<HTMLElement> });
  private readonly _error = viewChild<ElementRef<HTMLElement>>("error");

  // states
  protected readonly hasWrongChild = signal(false);

  // variables
  readonly defaults = computed(() => ({
    variant: this.variant(),
    color: this.color(),
    size: this.size(),
    border: this.border(),
    upperCase: this.upperCase(),
  }));
  readonly isInvalid = computed(() => Boolean(this.validation()?.text));
  readonly isGroupDisabled = computed(() => this.isDisabled());
  readonly itemFlex = computed(() => {
    const columns = this.columns();
    return columns ? `0 0 calc(${100 / columns}% - var(--space-16))` : null;
  });

  constructor() {
    super();
    // effects
    useValidationScroll(
      () => this._error()?.nativeElement ?? null,
      () => this.validation(),
    );

    // Gruba başka bir eleman konduysa React'teki gibi uyarı gösterilir
    afterNextRender(() => {
      const children = Array.from((this._items()?.nativeElement as HTMLElement | undefined)?.children ?? []);
      if (children.every((child) => this.ALLOWED.includes(child.localName))) return;
      console.error(this.ERROR);
      this.hasWrongChild.set(true);
    });
  }
}
