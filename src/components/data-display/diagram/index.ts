import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import type { IDiagramNodeClick } from "./IProps";
import type { Endpoint, LinkDrag, PortSide, Position } from "./types";
import "../../../assets/css/components/data-display/diagram/styles.css";
import {
  NEW_NODE_SIZE,
  buildCurvePath,
  edgesKey,
  isDuplicateEdge,
  nodesKey,
  portCenter,
  portFromApproach,
  positionForNewNode,
  resolveInteraction,
  sameEndpoint,
} from "./helpers";
import { HarTooltip } from "../../feedback/tooltip";
import { HarButton } from "../../form/button";
import { HarIcon } from "../../icons";
import { HarBox } from "../../layout/grid-system";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IDiagramLocale from "../../../libs/core/application/locales/diagram/IDiagramLocale";
import DiagramEN from "../../../libs/core/application/locales/diagram/en";
import DiagramTR from "../../../libs/core/application/locales/diagram/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import type { EdgeData, NodeData } from "../../../libs/infrastructure/types";

const PORTS: PortSide[] = ["top", "right", "bottom", "left"];
const SNAP_THRESHOLD = 36;
const LINK_THRESHOLD = 12;
const CLICK_THRESHOLD = 5;
const ZOOM_INTENSITY = 0.1;
const MAX_SCALE = 4;
const MIN_SCALE = 0.1;

const portKey = (id: string | number, port: PortSide) => `${id}:${port}`;

/**
 * @example
 * ```html
 * <har-diagram [(nodes)]="nodes" [(edges)]="edges" [renderNode]="node" />
 * <ng-template #node let-node>{{ node.data }}</ng-template>
 * ```
 */
@Component({
  selector: "har-diagram",
  imports: [HarBox, HarButton, HarIcon, HarTooltip, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "har-diagram",
    "[class.is-linking]": "drawing()",
    "[class.is-readonly]": "config()?.readOnly",
    "[class.is-draggable]": "interaction().draggable",
    "[class.is-connectable]": "interaction().connectable",
    "[class.is-reconnectable]": "interaction().reconnectable",
    "[style.--diagram-edge-color]": "config()?.color",
    "(pointerdown)": "handlePanStart($event)",
    "(pointerup)": "handlePointerUp($event)",
    "(pointercancel)": "handlePointerUp($event)",
    "(lostpointercapture)": "handlePointerUp($event)",
  },
  template: `
    <div #content class="content">
      <div #wrapper class="nodes-wrapper">
        <div class="edges">
          <svg class="edge-layer" width="8000" height="8000">
            @for (edge of edgeList(); track edge.id) {
              <g
                #edgeGroup
                class="edge"
                [style.visibility]="reconnectId() === edge.id ? 'hidden' : null"
                (pointerdown)="handleEdgeDown($event, edge)"
              >
                <path class="hit" />
                <path class="flow" />
              </g>
            }
          </svg>

          <svg class="edge-temp" width="8000" height="8000" [attr.aria-hidden]="!drawing()">
            <path #tempPath [style.visibility]="drawing() ? 'visible' : 'hidden'" />
          </svg>
        </div>

        <div class="nodes">
          @for (node of nodeList(); track node.id) {
            <div
              #nodeElement
              class="node"
              [style.left.px]="node.position.x"
              [style.top.px]="node.position.y"
              (pointerdown)="handleNodeDown($event, node.id)"
            >
              @for (port of PORTS; track port) {
                <span #portElement [class]="'port ' + port" (pointerdown)="handlePortDown($event, node.id, port)"></span>
              }

              <span class="node-content">
                @if (renderNode()) {
                  @let content = CONTENT.Render(renderNode(), node, {});
                  <ng-container
                    [ngTemplateOutlet]="CONTENT.Template(content)"
                    [ngTemplateOutletContext]="CONTENT.Scope(node, {})"
                  />{{ CONTENT.Text(content) }}
                } @else if (isPlaceholder(node)) {
                  <span class="node-placeholder">
                    <span class="node-placeholder-dot"></span>
                    <span>{{ CONTENT.Text(node.data) }}</span>
                  </span>
                } @else {
                  <ng-container [ngTemplateOutlet]="CONTENT.Template(node.data)" />{{ CONTENT.Text(node.data) }}
                }
              </span>
            </div>
          }
        </div>
      </div>
    </div>

    <div class="zoom-buttons" (pointerdown)="$event.stopPropagation()">
      <har-box>
        <ng-template #dash><svg harIcon="Dash" fill="currentColor"></svg></ng-template>
        <har-tooltip [text]="t('Diagram.Zoom.Out.Tooltip')">
          <button
            harButton
            variant="borderless"
            color="gray"
            shape="square"
            [icon]="{ element: dash }"
            [attr.aria-label]="t('Diagram.Zoom.Out.Tooltip')"
            (click)="handleZoom(-ZOOM_INTENSITY)"
          ></button>
        </har-tooltip>

        <div class="zoom-percent">{{ scaleLabel() }}%</div>

        <ng-template #add><svg harIcon="Add" fill="currentColor"></svg></ng-template>
        <har-tooltip [text]="t('Diagram.Zoom.In.Tooltip')">
          <button
            harButton
            variant="borderless"
            color="gray"
            shape="square"
            [icon]="{ element: add }"
            [attr.aria-label]="t('Diagram.Zoom.In.Tooltip')"
            (click)="handleZoom(ZOOM_INTENSITY)"
          ></button>
        </har-tooltip>

        @if (scaleLabel() !== 100) {
          <har-tooltip [text]="t('Diagram.Zoom.Reset.Tooltip')">
            <button harButton variant="borderless" color="gray" (click)="handleZoomReset()">{{
              t("Diagram.Zoom.Reset.Text")
            }}</button>
          </har-tooltip>
        }
      </har-box>
    </div>
  `,
})
export class HarDiagram<N extends NodeData = NodeData> {
  readonly nodes = input.required<IProps<N>["nodes"]>();
  readonly edges = input.required<IProps<N>["edges"]>();
  readonly renderNode = input<IProps<N>["renderNode"]>();
  readonly config = input<IProps<N>["config"]>();
  readonly nodesChange = output<N[]>();
  readonly edgesChange = output<EdgeData[]>();
  readonly nodeClick = output<IDiagramNodeClick<N>>();

  // refs
  private readonly _diagram = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _content = viewChild.required<ElementRef<HTMLElement>>("content");
  private readonly _wrapper = viewChild.required<ElementRef<HTMLElement>>("wrapper");
  private readonly _tempPath = viewChild.required<ElementRef<SVGPathElement>>("tempPath");
  private readonly _nodeRefs = viewChildren<ElementRef<HTMLElement>>("nodeElement");
  private readonly _portRefs = viewChildren<ElementRef<HTMLElement>>("portElement");
  private readonly _edgeRefs = viewChildren<ElementRef<SVGGElement>>("edgeGroup");
  // Sürükleme sırasında konumlar buradan okunur; her piksel için yeniden çizim yapılmaz
  private readonly _positions = new Map<string, Position>();
  // Boş alana bırakılarak eklenen düğümler yer tutucu görünümüyle çizilir
  private readonly _placeholders = new Set<string | number>();
  private _frame: number | null = null;
  private _targetPort: string | null = null;
  // refs -> Pan / Zoom
  private _pan: Position = { x: 0, y: 0 };
  private _panStart: Position | null = null;
  private _scale = 1;
  // refs -> Drag
  private _dragged: { id: string | number; mouse: Position; origin: Position; moved: boolean } | null = null;
  // refs -> Drawing
  private _link: LinkDrag | null = null;
  private _linkGrab: Position | null = null;
  private _linkCursor: Position | null = null;

  // states
  // Dışarıdan gelen düğümler değişince içerideki kopya yenilenir. Yalnız içerik değiştiyse
  // kullanıcının taşıdığı düğümler yerinde kalır.
  protected readonly nodeList = linkedSignal<N[], N[]>({
    source: this.nodes,
    computation: (next, previous) => {
      if (!previous || nodesKey(next) !== nodesKey(previous.source)) return next;

      const incoming = new Map(next.map((node) => [node.id, node]));
      return previous.value.map((node) => {
        const match = incoming.get(node.id);
        return match && match !== node ? { ...match, position: node.position } : node;
      });
    },
  });
  // Bağlantılar düğümlerden ayrı izlenir; yalnız biri iki yönlü bağlandığında öteki geri alınmaz
  protected readonly edgeList = linkedSignal<EdgeData[], EdgeData[]>({
    source: this.edges,
    computation: (next, previous) =>
      previous && edgesKey(next) === edgesKey(previous.source) ? previous.value : next,
  });
  protected readonly scaleLabel = signal(100);
  protected readonly drawing = signal(false);
  protected readonly reconnectId = signal<string | number | null>(null);

  // hooks
  protected readonly t = useTranslation<IDiagramLocale>(() => String(this.config()?.locale ?? "tr"), {
    tr: DiagramTR,
    en: DiagramEN,
  }).t;

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly PORTS = PORTS;
  protected readonly ZOOM_INTENSITY = ZOOM_INTENSITY;
  protected readonly interaction = computed(() => resolveInteraction(this.config()));
  // Sorgular elemanları çizim sırasıyla verir; sıra listelerle aynıdır
  private readonly nodeElements = computed(() => {
    const nodes = this.nodeList();
    return new Map(
      this._nodeRefs()
        .slice(0, nodes.length)
        .map((ref, index) => [String(nodes[index].id), ref.nativeElement]),
    );
  });
  private readonly portElements = computed(() => {
    const keys = this.nodeList().flatMap((node) => PORTS.map((port) => portKey(node.id, port)));
    return new Map(this._portRefs().map((ref, index) => [keys[index], ref.nativeElement]));
  });
  private readonly edgeGroups = computed(() => {
    const edges = this.edgeList();
    return new Map(
      this._edgeRefs()
        .slice(0, edges.length)
        .map((ref, index) => [String(edges[index].id), ref.nativeElement]),
    );
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    // effects
    // Bağlantılar düğümlerin ekrandaki boyutuna göre çizildiği için listeler değişince çizimden sonra yenilenir
    afterRenderEffect(() => {
      const nodes = this.nodeList();
      if (!this._dragged) {
        this._positions.clear();
        nodes.forEach((node) => this._positions.set(String(node.id), { ...node.position }));
      }
      this.paintEdges();
    });

    // Düğümün boyutu yazı tipi ya da içerik gelince de değişir; bağlantı uçları kenarda kalır
    afterRenderEffect((onCleanup) => {
      const observer = new ResizeObserver(() => this.paintEdges());
      this.nodeElements().forEach((element) => observer.observe(element));
      onCleanup(() => observer.disconnect());
    });

    // Tekerlek sayfayı kaydırmasın diye pasif olmayan dinleyici gerekir; imleç hareketi de şablonu
    // her pikselde yeniden denetletmesin diye elle bağlanır
    afterNextRender(() => {
      this.applyViewTransform();
      this._content().nativeElement.addEventListener("wheel", this.handleWheel, { passive: false });
      this._diagram.addEventListener("pointermove", this.handlePointerMove);
    });

    destroyRef.onDestroy(() => {
      if (this._frame !== null) cancelAnimationFrame(this._frame);
    });
  }

  // methods
  protected isPlaceholder(node: N) {
    return this._placeholders.has(node.id) && typeof node.data === "string";
  }

  private commitNodes(next: N[]) {
    this.nodeList.set(next);
    this._positions.clear();
    next.forEach((node) => this._positions.set(String(node.id), { ...node.position }));
    this.nodesChange.emit(next);
  }

  private commitEdges(next: EdgeData[]) {
    this.edgeList.set(next);
    this.edgesChange.emit(next);
  }

  private readonly applyViewTransform = () => {
    this._wrapper().nativeElement.style.transform = `translate(${this._pan.x}px, ${this._pan.y}px) scale(${this._scale})`;
    this._content().nativeElement.style.backgroundPosition = `${this._pan.x}px ${this._pan.y}px`;
    this.scaleLabel.set(Math.round(this._scale * 100));
  };

  private readonly getPortCenter = ({ id, port }: Endpoint): Position | null => {
    const position = this._positions.get(String(id));
    if (!position) return null;

    const element = this.nodeElements().get(String(id));
    return portCenter(
      position,
      {
        width: element?.offsetWidth || NEW_NODE_SIZE.width,
        height: element?.offsetHeight || NEW_NODE_SIZE.height,
      },
      port,
    );
  };

  private readonly paintEdges = () => {
    this.edgeList().forEach((edge) => {
      const from = this.getPortCenter(edge.from);
      const to = this.getPortCenter(edge.to);
      const path = from && to ? buildCurvePath(from, edge.from.port, to, edge.to.port) : "";
      this.edgeGroups()
        .get(String(edge.id))
        ?.querySelectorAll("path")
        .forEach((element) => element.setAttribute("d", path));
    });
  };

  private readonly clientToContent = (event: PointerEvent): Position => {
    const rect = this._diagram.getBoundingClientRect();

    return {
      x: (event.clientX - rect.left - this._pan.x) / this._scale,
      y: (event.clientY - rect.top - this._pan.y) / this._scale,
    };
  };

  private readonly getClosestPort = (position: Position, ignore: Endpoint): Endpoint | null => {
    let best: Endpoint | null = null;
    let bestDistance = SNAP_THRESHOLD;

    for (const { id } of this.nodeList()) {
      for (const port of PORTS) {
        if (sameEndpoint({ id, port }, ignore)) continue;

        const center = this.getPortCenter({ id, port });
        if (!center) continue;

        const distance = Math.hypot(position.x - center.x, position.y - center.y);
        if (distance > bestDistance || (best && distance === bestDistance)) continue;

        best = { id, port };
        bestDistance = distance;
      }
    }

    return best;
  };

  private readonly markTargetPort = (target: Endpoint | null) => {
    const next = target ? portKey(target.id, target.port) : null;
    if (this._targetPort === next) return;

    if (this._targetPort) this.portElements().get(this._targetPort)?.classList.remove("is-target");
    if (next) this.portElements().get(next)?.classList.add("is-target");
    this._targetPort = next;
  };

  private readonly paintTempPath = (from: Position, fromPort: PortSide, to: Position) =>
    this._tempPath().nativeElement.setAttribute("d", buildCurvePath(from, fromPort, to, portFromApproach(from, to)));

  private readonly capturePointer = (event: PointerEvent) => this._diagram.setPointerCapture(event.pointerId);

  // methods -> Zoom
  private readonly zoomAround = (delta: number, point: Position) => {
    const next = Math.max(MIN_SCALE, Math.min(MAX_SCALE, this._scale + delta));
    if (next === this._scale) return;

    // İşaret edilen nokta yakınlaştırma sırasında yerinde kalır
    this._pan = {
      x: point.x - ((point.x - this._pan.x) / this._scale) * next,
      y: point.y - ((point.y - this._pan.y) / this._scale) * next,
    };
    this._scale = next;
    this.applyViewTransform();
  };

  protected readonly handleZoom = (delta: number) => {
    const rect = this._content().nativeElement.getBoundingClientRect();
    this.zoomAround(delta, { x: rect.width / 2, y: rect.height / 2 });
  };

  protected readonly handleZoomReset = () => {
    this._scale = 1;
    this._pan = { x: 0, y: 0 };
    this.applyViewTransform();
  };

  private readonly handleWheel = (event: WheelEvent) => {
    const rect = this._content().nativeElement.getBoundingClientRect();
    event.preventDefault();
    this.zoomAround(event.deltaY > 0 ? -ZOOM_INTENSITY : ZOOM_INTENSITY, {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  };

  // methods -> Pointer
  protected readonly handlePanStart = (event: PointerEvent) => {
    if (event.button !== 0 || this._dragged || this._link) return;
    if ((event.target as Element).closest(".node, .zoom-buttons, .edge")) return;

    event.preventDefault();
    this._panStart = { x: event.clientX - this._pan.x, y: event.clientY - this._pan.y };
    this.capturePointer(event);
  };

  protected readonly handleNodeDown = (event: PointerEvent, id: string | number) => {
    const position = this._positions.get(String(id));
    if (event.button !== 0 || !position) return;

    event.stopPropagation();
    this._dragged = { id, mouse: { x: event.clientX, y: event.clientY }, origin: { ...position }, moved: false };
    this.capturePointer(event);
  };

  private readonly startLink = (event: PointerEvent, link: LinkDrag, point: Position) => {
    this._link = link;
    this._linkGrab = point;
    this._linkCursor = point;
    this.reconnectId.set(link.mode === "reconnect" ? link.edgeId : null);
    this.drawing.set(true);
    this.capturePointer(event);
  };

  protected readonly handlePortDown = (event: PointerEvent, id: string | number, port: PortSide) => {
    if (event.button !== 0 || !this.interaction().connectable) return;

    event.stopPropagation();
    event.preventDefault();

    const start = this.getPortCenter({ id, port });
    if (start) this.startLink(event, { mode: "create", source: { id, port, start } }, start);
  };

  protected readonly handleEdgeDown = (event: PointerEvent, edge: EdgeData) => {
    if (event.button !== 0 || !this.interaction().reconnectable) return;

    event.stopPropagation();
    event.preventDefault();

    const point = this.clientToContent(event);
    const from = this.getPortCenter(edge.from);
    const to = this.getPortCenter(edge.to);
    if (!from || !to) return;

    // Tutulan noktaya yakın uç serbest kalır, öteki uç yerinde durur
    const isFrom = Math.hypot(point.x - from.x, point.y - from.y) <= Math.hypot(point.x - to.x, point.y - to.y);
    const anchor = isFrom ? { ...edge.to, start: to } : { ...edge.from, start: from };

    this.startLink(event, { mode: "reconnect", edgeId: edge.id, end: isFrom ? "from" : "to", anchor }, point);
    this.paintTempPath(anchor.start, anchor.port, point);
  };

  private readonly moveNode = (event: PointerEvent) => {
    if (!this._dragged || !this.interaction().draggable) return;

    const deltaX = event.clientX - this._dragged.mouse.x;
    const deltaY = event.clientY - this._dragged.mouse.y;
    if (!this._dragged.moved && Math.hypot(deltaX, deltaY) <= CLICK_THRESHOLD) return;
    this._dragged.moved = true;

    const key = String(this._dragged.id);
    const position = { x: this._dragged.origin.x + deltaX / this._scale, y: this._dragged.origin.y + deltaY / this._scale };
    this._positions.set(key, position);

    const element = this.nodeElements().get(key);
    if (element) {
      element.style.left = `${position.x}px`;
      element.style.top = `${position.y}px`;
    }

    this._frame ??= requestAnimationFrame(() => {
      this._frame = null;
      this.paintEdges();
    });
  };

  private readonly handlePointerMove = (event: PointerEvent) => {
    if (this._panStart) {
      this._pan = { x: event.clientX - this._panStart.x, y: event.clientY - this._panStart.y };
      this.applyViewTransform();
      return;
    }

    if (this._link) {
      const origin = this._link.mode === "create" ? this._link.source : this._link.anchor;
      this._linkCursor = this.clientToContent(event);
      this.paintTempPath(origin.start, origin.port, this._linkCursor);
      this.markTargetPort(this.getClosestPort(this._linkCursor, origin));
      return;
    }

    this.moveNode(event);
  };

  private readonly createLinkedNode = (origin: Endpoint & { start: Position }, point: Position) => {
    const id = crypto.randomUUID();
    const port = portFromApproach(origin.start, point);

    this._placeholders.add(id);
    const node: NodeData = { id, position: positionForNewNode(point, port), data: this.t("Diagram.Node.New") };
    // Eklenen düğümde yalnız ortak alanlar bulunur; kullanıcının ek alanları boş gelir
    this.commitNodes([...this.nodeList(), node as N]);
    this.commitEdges([
      ...this.edgeList(),
      { id: crypto.randomUUID(), from: { id: origin.id, port: origin.port }, to: { id, port } },
    ]);
  };

  private readonly finishLink = (link: LinkDrag, point: Position) => {
    const { id, port, start } = link.mode === "create" ? link.source : link.anchor;
    const origin: Endpoint = { id, port };
    const grab = this._linkGrab ?? start;
    const isDragged = Math.hypot(point.x - grab.x, point.y - grab.y) > LINK_THRESHOLD;
    const closest = this.getClosestPort(point, origin);

    if (link.mode === "create") {
      if (closest) {
        if (isDuplicateEdge(this.edgeList(), origin, closest)) return;
        this.commitEdges([...this.edgeList(), { id: crypto.randomUUID(), from: origin, to: closest }]);
      } else if (isDragged && this.interaction().creatable) {
        this.createLinkedNode({ ...origin, start }, point);
      }
      return;
    }

    if (closest) {
      const from = link.end === "from" ? closest : origin;
      const to = link.end === "to" ? closest : origin;
      if (isDuplicateEdge(this.edgeList(), from, to, link.edgeId)) return;

      // Uç eski yerine bırakıldıysa değişiklik bildirilmez
      const current = this.edgeList().find((edge) => edge.id === link.edgeId);
      if (current && sameEndpoint(current.from, from) && sameEndpoint(current.to, to)) return;

      this.commitEdges(this.edgeList().map((edge) => (edge.id === link.edgeId ? { ...edge, from, to } : edge)));
    } else if (isDragged && this.interaction().disconnectable) {
      this.commitEdges(this.edgeList().filter((edge) => edge.id !== link.edgeId));
    }
  };

  protected readonly handlePointerUp = (event: PointerEvent) => {
    const isCancelled = event.type === "pointercancel";
    const link = this._link;
    const dragged = this._dragged;
    this._link = null;
    this._dragged = null;
    this._panStart = null;

    if (link) {
      if (!isCancelled) this.finishLink(link, this._linkCursor ?? this.clientToContent(event));
      this._linkGrab = null;
      this._linkCursor = null;
      this.markTargetPort(null);
      this.reconnectId.set(null);
      this.drawing.set(false);
      this._tempPath().nativeElement.setAttribute("d", "");
    }

    if (dragged?.moved) {
      const position = this._positions.get(String(dragged.id));
      if (position) {
        this.commitNodes(
          this.nodeList().map((node) => (node.id === dragged.id ? { ...node, position: { ...position } } : node)),
        );
      }
    } else if (dragged && event.type === "pointerup") {
      const node = this.nodeList().find((item) => item.id === dragged.id);
      if (node) this.nodeClick.emit({ node, event });
    }
  };
}
