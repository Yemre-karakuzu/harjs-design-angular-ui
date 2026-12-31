// Yayınlanan her bileşen burada en az bir kez çizilir; şablon tip denetimi (strictTemplates) ve SSR hataları böyle yakalanır.
export const component = `
import { Component, inject, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import {
  HAR_AVATAR,
  HAR_BADGE,
  HAR_BUTTON,
  HAR_CHECKBOX,
  HAR_GRID_SYSTEM,
  HAR_INPUT,
  HAR_LAYOUT,
  HAR_RADIO,
  HAR_SPLITTER,
  HAR_TIMELINE,
  HAR_TYPOGRAPHY,
  HAR_WIZARD,
  HarAccordion,
  HarAlert,
  HarBreadcrumb,
  HarCalendar,
  HarCard,
  HarChip,
  HarConfirmService,
  HarDatePicker,
  HarDiagram,
  HarDivider,
  HarDnD,
  HarDrawer,
  HarEmptyState,
  HarGantt,
  HarIcon,
  HarKanbanBoard,
  HarLoading,
  HarLoadingService,
  HarMenu,
  HarModal,
  HarNotification,
  HarNotificationService,
  HarPagination,
  HarPaper,
  HarPie,
  HarPopover,
  HarPopupConfirm,
  HarProgress,
  HarRating,
  HarSearchField,
  HarSegmentedControl,
  HarSelect,
  HarSkeleton,
  HarSlider,
  HarSpinner,
  HarSteps,
  HarSwitch,
  HarTable,
  HarTabs,
  HarTextEditor,
  HarToggleTip,
  HarTooltip,
  HarTour,
  HarTransferList,
  HarTreeView,
  HarUpload,
} from "@harjs/angular-ui";
import type { DateRangeValue, EdgeData, GanttTask, NavigationMenuProps, NodeData, Option, TableColumnProps } from "@harjs/angular-ui/types";

@Component({
  selector: "app-root",
  imports: [
    FormsModule, ReactiveFormsModule, HAR_AVATAR, HAR_BADGE, HAR_BUTTON, HAR_CHECKBOX, HAR_GRID_SYSTEM, HAR_RADIO, HAR_TIMELINE, HAR_TYPOGRAPHY,
    HarAccordion, HarAlert, HarCard, HarChip, HarDivider, HarEmptyState, HarIcon, HarLoading, HarNotification, HarPaper,
    HarPie, HarPopupConfirm, HarProgress, HarRating, HarSearchField, HarSegmentedControl, HarSkeleton,
    HarSlider, HarSpinner, HarSwitch, HarTooltip, HAR_LAYOUT, HAR_SPLITTER, HAR_WIZARD, HarBreadcrumb, HarDrawer,
    HarMenu, HarModal, HarPopover, HarSteps, HarTabs, HarToggleTip, HarTour,
    HAR_INPUT, HarDatePicker, HarPagination, HarSelect, HarTextEditor, HarUpload,
    HarCalendar, HarDiagram, HarDnD, HarGantt, HarKanbanBoard, HarTable, HarTransferList, HarTreeView,
  ],
  template: \`
    <ng-template #custom><svg harIcon="Trash" [size]="20" /></ng-template>

    <button harButton color="blue" (click)="save()">Compatibility smoke test</button>
    <button harButton loading disabled [icon]="{ element: 'Add' }">Loading</button>
    <button harButton shape="square" aria-label="Sil" [icon]="{ element: custom, position: 'end' }"></button>
    <har-button-group size="sm"><button harButton>One</button><button harButton>Two</button></har-button-group>
    <har-button-action title="Actions"><button harButton>Edit</button></har-button-action>
    <har-button-split (click)="save()">Save<button harButton>Save as</button></har-button-split>

    <har-alert status="success" heading="Heading" [message]="['One', ['Two']]" [emphasize]="['One']" />
    <har-alert variant="filled" [config]="{ bar: { side: 'top' } }">Content</har-alert>
    <har-spinner />
    <har-loading />
    <har-notification title="Title" [trigger]="shown()" />
    <har-popup-confirm title="Title" message="Message" status="delete" [isOpen]="shown()" (confirm)="shown.set(false)" />

    <har-row><har-column [size]="{ md: 6 }"><har-flex flexWrap="wrap" [gap]="8"><har-box>Box</har-box></har-flex></har-column></har-row>
    <har-grid [columns]="2" gap="var(--space-8)"><har-grid-item [colSpan]="2">Item</har-grid-item></har-grid>

    <h2 harTitle upperCase>Title</h2>
    <p harParagraph color="gray-500" align="center">Paragraph</p>
    <blockquote harBlockquote cite="Ada Lovelace">Quote</blockquote>
    <pre harCode lang="json" [code]="source"></pre>
    <kbd harKbd>Ctrl</kbd>

    <har-accordion [items]="[{ key: 'a', title: 'Title', content: custom }]" [(value)]="open" [multiple]="false" />
    <har-avatar-group [max]="1" size="sm"><har-avatar name="Ada Lovelace" status="online" /><har-avatar name="Alan Turing" /></har-avatar-group>
    <har-badge [count]="120" [config]="{ overflowCount: 99 }"><har-avatar name="Ada" /></har-badge>
    <button harBadge text="New" status="success" (click)="save()"></button>
    <har-badge-ribbon text="New"><har-card title="Card" [actions]="custom" status="success">Content</har-card></har-badge-ribbon>
    <har-chip text="Chip" color="blue" [icon]="{ element: 'Check' }" deletable (delete)="save()" />
    <har-divider>or</har-divider>
    <har-empty-state title="Empty" description="Nothing yet" [action]="custom" illustration="search" />
    <section harPaper title="Paper" [elevation]="2">Content</section>
    <ol harTimeline [config]="{ side: 'alternate' }"><li harTimelineItem title="One" indicator="Check">Content</li><li harTimelineItem title="Two" [indicator]="2"></li></ol>
    <har-pie title="Orders" [data]="[{ value: 60, text: 'Mobile' }, { value: 40, text: 'Desktop' }]" [size]="120" />
    <har-progress [value]="40" isVisibleValue /><har-progress type="circle" [value]="64" size="lg" />
    <har-skeleton shape="circle" [width]="40" />
    <har-rating label="Score" [(ngModel)]="score" name="score" [config]="{ half: true, icon: 'Heart-Fill' }" />
    <har-segmented-control aria-label="Period" [options]="[{ value: 'day', label: 'Day' }, { value: 'week', icon: 'Clock' }]" [formControl]="period" />
    <har-switch label="Active" [(checked)]="active" [icon]="{ checked: 'Check' }" /><har-switch [formControl]="accepted" required />

    <har-tooltip text="Tooltip" direction="right"><button harButton>Hover</button></har-tooltip><har-tooltip [text]="['One', 'Two']" open>Text</har-tooltip>
    <har-checkbox-group title="Features" color="blue" [columns]="2" [validation]="{ text: 'Required' }">
      <har-checkbox label="One" [(checked)]="active" indeterminate /><har-checkbox-card title="Two" [icon]="custom" [formControl]="accepted" />
    </har-checkbox-group>
    <har-radio-group title="Plan" orientation="horizontal" [formControl]="period"><har-radio label="Day" value="day" /><har-radio-card title="Week" value="week" icon="Clock" /></har-radio-group>
    <har-radio label="Single" value="day" [(selected)]="single" />
    <har-search-field placeholder="Search" [shortcut]="['Ctrl', 'K']" [(ngModel)]="query" name="query" (clear)="save()" />
    <har-slider label="Volume" [(value)]="volume" (changeEnd)="volume.set($event)" [config]="{ showValue: true, marks: [0, { value: 50, label: 'Half' }] }" />
    <har-slider multiple aria-label="Price" [(ngModel)]="price" name="price" [config]="{ thumb: { icon: 'Check', tooltip: true } }" />

    <har-popover title="Title" message="Message" confirmable (confirm)="save()"><button harButton>Open</button></har-popover>
    <har-toggle-tip content="Tip" [defaultOpen]="true" /><har-toggle-tip [content]="custom"><button harButton>Tip</button></har-toggle-tip>
    <har-modal title="Title" [(open)]="active" [footer]="custom">Content</har-modal>
    <har-drawer title="Title" name="drawer" placement="left" [(open)]="active" [tabs]="steps" [content]="step" (close)="save()" />
    <har-tabs name="tabs" [tabs]="steps" [content]="step" [(activeTab)]="index" /><har-tabs name="stored" [tabs]="steps" orientation="vertical">Shared</har-tabs>
    <har-tour name="tour" [steps]="[{ target: 'main', title: 'Title', description: 'Message' }]" [(open)]="active" (finish)="save()" />
    <ng-template #step let-step let-order="index" let-errors="errors">{{ step.title }} {{ order }}</ng-template>
    <nav harBreadcrumb [items]="[{ label: 'Home', href: '/' }, { label: custom, menu: [{ label: 'Other', href: '/other' }] }, { label: 'Page' }]" [maxItems]="2" separator="›"></nav>
    <har-steps name="steps" [steps]="steps" [content]="step" [(currentStep)]="index" /><har-steps name="flow" [steps]="steps" direction="vertical" [config]="{ header: true }"><button harButton>Extra</button></har-steps>
    <har-wizard name="wizard" title="Wizard" [steps]="steps" [content]="step" (completed)="save()" />
    <har-wizard-drawer name="wizard-drawer" title="Wizard" [steps]="steps" [content]="step" [(open)]="active" />
    <har-layout name="shell" [headerHeight]="56" [theme]="{ common: { background: 'white' } }">
      <aside harLayoutSider [logo]="{ default: 'HARJS', mini: 'H' }" footer="Footer" defaultCollapsed><nav harMenu [data]="menu"></nav></aside>
      <har-layout><header harLayoutHeader [actions]="custom">Header</header><main harLayoutContent><section harLayoutSection maxWidth="960px">Section</section></main><footer harLayoutFooter>Footer</footer></har-layout>
    </har-layout>
    <nav harMenu variant="horizontal" [data]="menu"></nav>
    <har-splitter #splitter [config]="{ resetOnDoubleClick: true }" (resizeEnd)="save()">
      <har-splitter-panel [config]="{ defaultSize: '240px', collapsible: true }" (collapse)="save()"><button harButton (click)="splitter.toggle(0)">Toggle</button></har-splitter-panel>
      <har-splitter-panel>Content</har-splitter-panel>
    </har-splitter>

    <har-input label="Name" placeholder="Name" [(ngModel)]="query" name="name" [validation]="{ text: 'Required' }"><har-input-addon-before>https://</har-input-addon-before><har-input-icon position="end"><svg harIcon="Check"></svg></har-input-icon></har-input>
    <har-input type="password" [value]="query" (valueChange)="query = $event" required /><har-input-textarea [(ngModel)]="query" name="area" />
    <har-input-decimal [formControl]="amount" /><har-input-formatted-decimal [digits]="{ minimum: 2 }" [formControl]="amount" />
    <har-input-phone [options]="countries" [(option)]="code" [(ngModel)]="query" name="phone" />
    <har-input-pin [character]="4" [(ngModel)]="query" name="pin" /><har-input-tags [(value)]="open" (reject)="save()" />
    <har-select placeholder="Country" [options]="countries" [(value)]="country" /><har-select multiple creatable [options]="countries" [formControl]="selected" />
    <nav harPagination [totalRecords]="120" [(currentPage)]="page" [(perPage)]="perPage" (pageChange)="save()"></nav>
    <har-date-picker placeholder="Date" [(value)]="date" min="2024-01-01" /><har-date-picker multiple direction="row" [(value)]="range" [config]="{ isClock: true }" />
    <har-upload text="Upload" [(files)]="files" [allowedTypes]="['image/png']" [maxSize]="2" multiple (selectionChange)="save()" /><har-upload text="Drop" type="dropzone" />
    <har-text-editor placeholder="Message" [(value)]="html" [dynamicList]="{ render: { display: 'text', items: countries } }" (tagged)="save()" [toolbar]="['bold', 'divider', 'link']" [config]="{ counter: { max: 200 } }" />

    <har-dnd [(data)]="rows" [itemKey]="rowKey" [renderItem]="row" />
    <ng-template #row let-item let-index="index">{{ index }} {{ item.title }}</ng-template>
    <har-transfer-list [data]="rows()" [itemKey]="rowKey" [renderItem]="row" [(value)]="keys" (transfer)="save()" />
    <har-tree-view multiple [data]="tree" [itemKey]="rowKey" [renderItem]="row" [(value)]="keys" [(expanded)]="keys" [config]="{ checkbox: true, search: true }" />
    <har-calendar trackedBy="title" [data]="events" [renderItem]="row" [currentDate]="day" view="Month" (eventClick)="save()" />
    <har-diagram [(nodes)]="nodes" [(edges)]="edges" [renderNode]="node" (nodeClick)="save()" /><ng-template #node let-node>{{ node.id }}</ng-template>
    <har-kanban-board [trackBy]="rowKey" [columns]="board" [renderItem]="row" (itemMove)="save()" (lazyLoad)="page.set($event.currentPage)" />
    <har-table title="Table" description="Rows" [trackBy]="rowKey" [data]="rows()" [columns]="columns" [cells]="{ title: cell }" [subrow]="row" [extra]="custom" [(selections)]="picked" reorderable rowClickable [pagination]="{ totalRecords: 2, perPage: 1 }"
      [actions]="{ create: { onClick: noop }, export: { onClick: noop } }" [config]="{ isSearchable: true, isProperties: true, globalSearch: true, subrow: { button: true } }" (rowClick)="save()" (rowEdit)="save()" (reorder)="rows.set($event)" />
    <ng-template #cell let-item let-value="value"><strong>{{ value }} {{ item.id }}</strong></ng-template>
    <har-gantt title="Gantt" [(data)]="tasks" zoom="week" showCriticalPath [renderTooltip]="tip" (taskClick)="save()" /><ng-template #tip let-task>{{ task.name }}</ng-template>
  \`,
})
export class App {
  protected readonly amount = new FormControl("12.5");
  protected readonly countries: Option[] = [{ value: "tr", text: "Türkiye" }, { value: "de", text: "Almanya" }];
  protected readonly country = signal<Option | undefined>(undefined);
  protected readonly code = signal<string | undefined>("+90");
  protected readonly selected = new FormControl<Option[]>([]);
  protected readonly page = signal(1);
  protected readonly perPage = signal(10);
  protected readonly date = signal<string | undefined>("2024-05-01");
  protected readonly range = signal<DateRangeValue | undefined>(undefined);
  protected readonly files = signal<File[]>([]);
  protected readonly html = signal<string | undefined>("<p>Hello</p>");
  protected readonly source = '{ "a": 1 }';
  protected readonly shown = signal(true);
  protected readonly open = signal(["a"]);
  protected readonly active = signal(false);
  protected readonly period = new FormControl("day");
  protected readonly accepted = new FormControl({ value: true, disabled: true });
  protected readonly single = signal<string | number | boolean | null | undefined>("day");
  protected readonly volume = signal(40);
  protected readonly index = signal(0);
  protected readonly steps = [{ key: "one", title: "One" }, { key: "two", title: "Two" }];
  protected readonly menu: NavigationMenuProps[] = [{ key: "home", render: "Home", icon: "Check" }, { key: "group", type: "group", render: "Group", submenu: [{ key: "child", render: "Child" }] }, { key: "line", type: "divider" }];
  protected readonly rows = signal([{ id: "1", title: "One", amount: 5, subitems: [{ id: "3" }] as object[] }, { id: "2", title: "Two", amount: 7 }]);
  protected readonly picked = signal<{ id: string; title: string; amount: number }[]>([]);
  protected readonly columns: TableColumnProps<{ id: string; title: string; amount: number }>[] = [{ key: "title", title: "Title", config: { sticky: "left" } }, { key: "amount", title: "Amount", editable: () => ({ type: "number" }) }];
  protected readonly keys = signal<(string | number)[]>(["1"]);
  protected readonly tree = [{ id: "g", title: "Group", subitems: [{ id: "1", title: "One" }] }];
  protected readonly day = new Date(2024, 4, 1);
  protected readonly events = [{ id: "1", title: "Event", start: new Date(2024, 4, 1, 9), end: new Date(2024, 4, 1, 10) }];
  protected readonly nodes = signal<NodeData[]>([{ id: 1, position: { x: 40, y: 40 }, data: "One" }, { id: 2, position: { x: 240, y: 120 }, data: "Two" }]);
  protected readonly edges = signal<EdgeData[]>([]);
  protected readonly board = [{ key: "todo", title: "Todo", items: [{ id: "1", title: "Card" }], columnProperties: { limit: 3 } }];
  protected readonly tasks = signal<GanttTask[]>([{ id: 1, name: "Task", start: "2024-05-01", end: "2024-05-04", progress: 40 }]);
  protected readonly rowKey = (item: { id: string }) => item.id;
  protected readonly noop = () => undefined;
  protected query = "";
  protected price = [20, 60];
  protected score = 3;
  private readonly notification = inject(HarNotificationService);
  private readonly confirm = inject(HarConfirmService);
  private readonly loading = inject(HarLoadingService);

  async save() {
    if (!(await this.confirm.ask({ title: "Kaydedilsin mi?", status: "save" }))) return;
    this.loading.setIsLoading(true);
    this.notification.success("Kaydedildi");
    this.loading.setIsLoading(false);
  }
}
`;
