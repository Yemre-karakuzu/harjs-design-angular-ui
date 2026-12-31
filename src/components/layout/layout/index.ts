import { HarLayoutContent } from "./Content";
import { HarLayoutFooter } from "./Footer";
import { HarLayoutHeader } from "./Header";
import { HarLayout } from "./Layout";
import { HarLayoutSection } from "./Section";
import { HarLayoutSider } from "./Sider";
import { useLayoutSider } from "./context";

/** Layout ve parçaları tek satırda: `imports: [HAR_LAYOUT]`. */
const HAR_LAYOUT = [
  HarLayout,
  HarLayoutHeader,
  HarLayoutSider,
  HarLayoutContent,
  HarLayoutSection,
  HarLayoutFooter,
] as const;

export {
  HAR_LAYOUT,
  HarLayout,
  HarLayoutContent,
  HarLayoutFooter,
  HarLayoutHeader,
  HarLayoutSection,
  HarLayoutSider,
  useLayoutSider,
};
