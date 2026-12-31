import { HarTimelineItem } from "./Item";
import { HarTimeline } from "./Timeline";

/** Timeline ve öğesi tek satırda: `imports: [HAR_TIMELINE]`. */
const HAR_TIMELINE = [HarTimeline, HarTimelineItem] as const;

export { HAR_TIMELINE, HarTimeline, HarTimelineItem };
