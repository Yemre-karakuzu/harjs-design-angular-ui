import "../../../assets/css/components/data-display/typography/styles.css";
import { HarBlockquote } from "./blockquote/Blockquote";
import { HarCode } from "./code/Code";
import { HarKbd } from "./kbd/Kbd";
import { HarParagraph } from "./paragraph/Paragraph";
import { HarTitle } from "./title/Title";

/** Tipografi bileşenlerinin hepsi tek satırda: `imports: [HAR_TYPOGRAPHY]`. */
const HAR_TYPOGRAPHY = [HarTitle, HarParagraph, HarBlockquote, HarCode, HarKbd] as const;

export { HAR_TYPOGRAPHY, HarBlockquote, HarCode, HarKbd, HarParagraph, HarTitle };
