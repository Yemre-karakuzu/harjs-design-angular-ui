import "../../../assets/css/components/layout/grid-system/styles.css";
import { HarBox } from "./box/Box";
import { HarColumn } from "./column/Column";
import { HarFlex } from "./flex/Flex";
import { HarGrid } from "./grid/Grid";
import { HarGridItem } from "./grid/Item";
import { HarRow } from "./row/Row";

/** Yerleşim bileşenlerinin hepsi tek satırda: `imports: [HAR_GRID_SYSTEM]`. */
const HAR_GRID_SYSTEM = [HarRow, HarColumn, HarFlex, HarBox, HarGrid, HarGridItem] as const;

export { HAR_GRID_SYSTEM, HarBox, HarColumn, HarFlex, HarGrid, HarGridItem, HarRow };
