import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  linkedSignal,
  output,
  untracked,
  viewChild,
} from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import "../../../../assets/css/components/form/input/textarea.css";
import { HarAttributes } from "../../../../libs/core/application/hooks/HarAttributes";
import type { AttributeMap } from "../../../../libs/core/application/hooks/HarAttributes";
import { HarControl } from "../../../../libs/core/application/hooks/HarControl";
import useValidationScroll from "../../../../libs/core/application/hooks/useValidationScroll";
import UID from "../../../../libs/infrastructure/shared/UID";

// Figma Textarea: Standard Input ile aynı etiket ve çerçeve, çok satırlı ve dikeyde boyutlanabilir.
@Component({
  selector: "har-input-textarea",
  imports: [HarAttributes],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarInputTextarea), multi: true }],
  host: {
    class: "har-textarea",
    "[class.is-error]": "!!validation()?.text",
    "[class.disabled]": "isDisabled()",
    // Bu nitelikler kök yerine textarea'ya gider
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
    "[attr.rows]": "null",
    "[attr.maxlength]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    @if (label()) {
      <label class="label" [attr.for]="textareaId()"
        >{{ label() }}@if (validation() || required()) {<span class="required" aria-hidden="true"> *</span>}</label
      >
    }
    <textarea
      #input
      [harAttributes]="textareaAttributes()"
      [value]="text()"
      [disabled]="isDisabled()"
      [readOnly]="readOnly()"
      [required]="required()"
      (input)="handleInput($event)"
    ></textarea>
    @if (validation()?.text) {
      <span [id]="textareaId() + '-error'" class="har-validation-text">{{ validation()?.text }}</span>
    }
  `,
})
export class HarInputTextarea extends HarControl<string> {
  readonly value = input<IProps["value"]>();
  readonly defaultValue = input<IProps["defaultValue"]>();
  readonly label = input<IProps["label"]>();
  readonly placeholder = input<IProps["placeholder"]>();
  readonly rows = input<IProps["rows"]>(4);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly validation = input<IProps["validation"]>();
  readonly attributes = input<IProps["attributes"]>();
  readonly id = input<string>();
  readonly name = input<string>();
  readonly maxLength = input<number | string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  readonly valueChange = output<string>();

  // refs
  private readonly _input = viewChild.required<ElementRef<HTMLTextAreaElement>>("input");

  // states
  protected readonly text = linkedSignal<string | undefined, string>({
    source: this.value,
    computation: (value, previous) => value ?? (previous ? "" : (untracked(this.defaultValue) ?? "")),
  });

  // hooks
  private readonly _injector = inject(Injector);
  private readonly _uid = UID.Next("har-textarea");

  // variables
  protected readonly textareaId = computed(() => this.id() ?? this._uid);
  protected readonly textareaAttributes = computed<AttributeMap>(() => ({
    id: this.textareaId(),
    name: this.name(),
    placeholder: this.placeholder(),
    rows: this.rows(),
    maxlength: this.maxLength(),
    "aria-label": this.ariaLabel(),
    "aria-labelledby": this.ariaLabelledBy(),
    "aria-describedby": this.validation()?.text ? `${this.textareaId()}-error` : this.ariaDescribedBy(),
    "aria-invalid": this.validation()?.text ? true : undefined,
    ...this.attributes(),
  }));

  constructor() {
    super();

    // effects
    useValidationScroll(() => this._input().nativeElement, this.validation);
  }

  // methods
  writeValue(value: string | null | undefined) {
    this.text.set(value ?? "");
  }

  focus() {
    this._input().nativeElement.focus();
  }

  protected handleInput(event: Event) {
    const element = event.target as HTMLTextAreaElement;
    this.text.set(element.value);
    this.valueChange.emit(element.value);
    this.notify(element.value);

    // Üst bileşen yeni değeri kabul etmezse yazılan metin geri alınır
    afterNextRender(
      () => {
        const value = this.value();
        if (value !== undefined) this.text.set(value);
        if (element.value !== this.text()) element.value = this.text();
      },
      { injector: this._injector },
    );
  }
}
