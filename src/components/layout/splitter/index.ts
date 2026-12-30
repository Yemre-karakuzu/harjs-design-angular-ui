import { HarSplitterPanel } from "./Panel";
import { HarSplitter } from "./Splitter";
import { useSplitter } from "./context";

/** Splitter ve paneli tek satırda: `imports: [HAR_SPLITTER]`. */
const HAR_SPLITTER = [HarSplitter, HarSplitterPanel] as const;

export { HAR_SPLITTER, HarSplitter, HarSplitterPanel, useSplitter };
