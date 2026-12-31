import { HarButton } from "./Button";
import { HarButtonAction } from "./action";
import { HarButtonGroup } from "./group";
import { HarButtonSplit } from "./split";

/** Button ve alt parçaları tek satırda: `imports: [HAR_BUTTON]`. */
const HAR_BUTTON = [HarButton, HarButtonGroup, HarButtonAction, HarButtonSplit] as const;

export { HAR_BUTTON, HarButton, HarButtonAction, HarButtonGroup, HarButtonSplit };
