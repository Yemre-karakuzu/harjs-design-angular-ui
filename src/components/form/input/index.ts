import { HarInput } from "./Input";
import { HarInputDecimal } from "./decimal/Decimal";
import { HarInputFormattedDecimal } from "./formatted-decimal/FormattedDecimal";
import { HarInputAddonAfter, HarInputAddonBefore, HarInputIcon } from "./parts";
import { HarInputPhone } from "./phone/Phone";
import { HarInputPin } from "./pin/Pin";
import { HarInputTags } from "./tags/Tags";
import { HarInputTextarea } from "./textarea/Textarea";

export {
  HarInput,
  HarInputAddonAfter,
  HarInputAddonBefore,
  HarInputDecimal,
  HarInputFormattedDecimal,
  HarInputIcon,
  HarInputPhone,
  HarInputPin,
  HarInputTags,
  HarInputTextarea,
};

/** Alan, ekleri ve hazır türleri; `imports: [HAR_INPUT]` ile birlikte alınır. */
export const HAR_INPUT = [
  HarInput,
  HarInputAddonAfter,
  HarInputAddonBefore,
  HarInputDecimal,
  HarInputFormattedDecimal,
  HarInputIcon,
  HarInputPhone,
  HarInputPin,
  HarInputTags,
  HarInputTextarea,
] as const;
