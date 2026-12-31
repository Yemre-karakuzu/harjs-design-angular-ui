import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  forwardRef,
  inject,
  input,
  signal,
} from "@angular/core";
import type IProps from "./IProps";
import "../../../../assets/css/components/form/button-group/styles.css";
import { HarAlert } from "../../../feedback/alert";
import { HAR_BUTTON_CONTEXT } from "../context";
import type { IButtonContext } from "../context";
import { optionalBoolean } from "../../../../libs/infrastructure/shared/INPUT";

const ERROR = "har-button-group can only have <button harButton> elements as children.";

@Component({
  selector: "har-button-group",
  imports: [HarAlert],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HAR_BUTTON_CONTEXT, useExisting: forwardRef(() => HarButtonGroup) }],
  host: { class: "har-button-group", role: "group" },
  template: `
    @if (invalid()) {
      <har-alert status="danger" [message]="ERROR" />
    } @else {
      <ng-content />
    }
  `,
})
export class HarButtonGroup implements IButtonContext {
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("gray");
  readonly size = input<IProps["size"]>();
  readonly border = input<IProps["border"]>();
  readonly shape = input<IProps["shape"]>();
  readonly align = input<IProps["align"]>();
  readonly icon = input<IProps["icon"]>();
  readonly fullWidth = input(undefined, { transform: optionalBoolean });
  readonly upperCase = input(undefined, { transform: optionalBoolean });
  readonly loading = input(undefined, { transform: optionalBoolean });
  readonly disabled = input(undefined, { transform: optionalBoolean });

  // refs
  private readonly _group = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // states
  protected readonly invalid = signal(false);

  // variables
  protected readonly ERROR = ERROR;
  readonly defaults = computed<Partial<IProps>>(() => ({
    variant: this.variant(),
    color: this.color(),
    size: this.size(),
    border: this.border(),
    shape: this.shape(),
    align: this.align(),
    icon: this.icon(),
    fullWidth: this.fullWidth(),
    upperCase: this.upperCase(),
    loading: this.loading(),
    disabled: this.disabled(),
  }));

  constructor() {
    // effects
    // Gruba düğme dışında bir eleman konduysa bitişik görünüm bozulur; React'teki gibi uyarı gösterilir
    afterNextRender(() => {
      if (Array.from(this._group.children).every((child) => child.classList.contains("har-button"))) return;
      console.error(ERROR);
      this.invalid.set(true);
    });
  }
}
