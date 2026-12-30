import { ChangeDetectionStrategy, Component, forwardRef } from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import { HarInputBase } from "./HarInputBase";
import { HAR_INPUT_CONTEXT } from "./context";
import { INPUT_IMPORTS, INPUT_TEMPLATE } from "./template";

@Component({
  selector: "har-input",
  imports: [INPUT_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarInput), multi: true },
    { provide: HAR_INPUT_CONTEXT, useExisting: forwardRef(() => HarInput) },
  ],
  template: INPUT_TEMPLATE,
})
export class HarInput extends HarInputBase {}
