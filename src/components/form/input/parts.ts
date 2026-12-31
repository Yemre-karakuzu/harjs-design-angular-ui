import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input } from "@angular/core";
import type { InputIconPosition } from "./IProps";
import { HAR_INPUT_CONTEXT, getAddonClassName } from "./context";

/** Alanın soluna eklenen bölüm. Yalnızca `har-input` içinde kullanılır. */
@Component({
  selector: "har-input-addon-before",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "_addonClassName()" },
  template: `<ng-content />`,
})
export class HarInputAddonBefore {
  // hooks
  private readonly _context = inject(HAR_INPUT_CONTEXT, { optional: true });

  // variables
  protected readonly _addonClassName = computed(() =>
    getAddonClassName("before", this, this._context?.addonsBefore()),
  );
}

/** Alanın sağına eklenen bölüm. Yalnızca `har-input` içinde kullanılır. */
@Component({
  selector: "har-input-addon-after",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "_addonClassName()" },
  template: `<ng-content />`,
})
export class HarInputAddonAfter {
  // hooks
  private readonly _context = inject(HAR_INPUT_CONTEXT, { optional: true });

  // variables
  protected readonly _addonClassName = computed(() => getAddonClassName("after", this, this._context?.addonsAfter()));
}

/** Alanın içinde duran ikon. `clickable`, tıklama dinleyen ikonun imlecini değiştirir. */
@Component({
  selector: "har-input-icon",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "_iconClassName()" },
  template: `<ng-content />`,
})
export class HarInputIcon {
  readonly position = input.required<InputIconPosition>();
  readonly clickable = input(false, { transform: booleanAttribute });

  // variables
  protected readonly _iconClassName = computed(
    () => `icon ${this.position()} ${this.clickable() ? "cursor-pointer" : "cursor-text"}`,
  );
}
