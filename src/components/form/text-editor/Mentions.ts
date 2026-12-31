import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type { ITextEditorList } from "./IProps";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import type ITextEditorLocale from "../../../libs/core/application/locales/text-editor/ITextEditorLocale";
import TextEditorTR from "../../../libs/core/application/locales/text-editor/tr";
import TextEditorEN from "../../../libs/core/application/locales/text-editor/en";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import {
  ALIAS_ITEM_HEIGHT,
  ALIAS_PANEL_MIN_WIDTH,
  ALIAS_VISIBLE_COUNT,
  DEFAULT_TRIGGER_KEY,
  calculateAliasPanelPosition,
  escapeHtml,
  estimateAliasPanelHeight,
  filterAliasItems,
  getAliasWindow,
  getAvatarTone,
  getDisplayText,
  getInitials,
  getTriggerQuery,
  scrollIndexIntoView,
  splitMatchParts,
  wrapIndex,
} from "./helpers";

/** Text Editor'ün tetikleyici karakterle açılan öneri paneli: konum, süzme, klavye ve etiketin eklenmesi. */
@Component({
  selector: "har-text-editor-mentions",
  imports: [HarPortal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <div
      *harPortal="isOpen()"
      #panel
      class="har-alias-panel"
      [class]="position()?.placement === 'top' ? 'is-top' : 'is-bottom'"
      [class.is-ready]="isReady()"
      role="listbox"
      [attr.aria-label]="t('TextEditor.Mentions')"
      [attr.aria-activedescendant]="items().length > 0 ? 'har-alias-option-' + navigationIndex() : null"
      [style.top.px]="position()?.top ?? 0"
      [style.left.px]="position()?.left ?? 0"
      [style.min-width.px]="PANEL_MIN_WIDTH"
    >
      <div class="har-alias-panel__header">
        <span class="har-alias-panel__query">{{ triggerKey() }}{{ query() }}</span>
        <span class="har-alias-panel__count">{{ items().length }}</span>
      </div>

      @if (items().length > 0) {
        <div #list class="har-alias-panel__list" [style.max-height.px]="LIST_HEIGHT" (scroll)="handleScroll($event)">
          <div class="har-alias-panel__spacer" [style.height.px]="visible().height">
            <div class="har-alias-panel__window" [style.transform]="'translateY(' + visible().offsetTop + 'px)'">
              @for (option of options(); track option.key) {
                <div
                  role="option"
                  class="har-alias-panel__option"
                  [id]="'har-alias-option-' + option.index"
                  [attr.aria-selected]="option.index === navigationIndex()"
                  [class.is-active]="option.index === navigationIndex()"
                  [style.height.px]="ITEM_HEIGHT"
                  (mouseenter)="navigationIndex.set(option.index)"
                  (mousedown)="handleMouseDown($event, option.item)"
                >
                  <span class="har-alias-panel__avatar" [class]="'is-' + option.tone" aria-hidden="true">{{
                    option.initials
                  }}</span>
                  <span class="har-alias-panel__label">
                    @for (part of option.parts; track $index) {
                      <span [class.har-alias-panel__match]="part.match">{{ part.text }}</span>
                    }
                  </span>
                </div>
              }
            </div>
          </div>
        </div>
      } @else {
        <div class="har-alias-panel__empty">{{ t("TextEditor.Mentions.Empty") }}</div>
      }

      <div class="har-alias-panel__hint">
        <span>↑↓ {{ t("TextEditor.Mentions.Navigate") }}</span>
        <span>↵ {{ t("TextEditor.Mentions.Select") }}</span>
        <span>esc {{ t("TextEditor.Mentions.Close") }}</span>
      </div>
    </div>
  `,
})
export class HarTextEditorMentions<T extends object> {
  readonly list = input<ITextEditorList<T>>();
  readonly disabled = input(false);
  readonly frame = input<HTMLIFrameElement>();
  readonly frameDocument = input<Document | null>(null);
  readonly locale = input<string>();

  // refs
  private readonly _panel = viewChild<ElementRef<HTMLElement>>("panel");
  private readonly _list = viewChild<ElementRef<HTMLElement>>("list");
  // Panele tıklanınca seçim kaybolabilir; etiketin yazılacağı metin düğümü saklanır
  private _target: Node | null = null;
  private _syncFrame = 0;
  private _scrollFrame = 0;

  // states
  private readonly caretRect = signal<DOMRect | null>(null);
  protected readonly query = signal("");
  protected readonly navigationIndex = signal(0);
  private readonly scrollTop = signal(0);
  protected readonly position = signal<{ top: number; left: number; placement: "top" | "bottom" } | null>(null);
  protected readonly isReady = signal(false);

  // hooks
  protected readonly t = useTranslation<ITextEditorLocale>(this.locale, { tr: TextEditorTR, en: TextEditorEN }).t;

  // variables
  protected readonly ITEM_HEIGHT = ALIAS_ITEM_HEIGHT;
  protected readonly LIST_HEIGHT = ALIAS_VISIBLE_COUNT * ALIAS_ITEM_HEIGHT;
  protected readonly PANEL_MIN_WIDTH = ALIAS_PANEL_MIN_WIDTH;
  protected readonly triggerKey = computed(() => this.list()?.triggerKey ?? DEFAULT_TRIGGER_KEY);
  protected readonly isOpen = computed(() => Boolean(this.list()) && this.caretRect() !== null);
  protected readonly items = computed(() => {
    const render = this.list()?.render;
    return this.isOpen() ? filterAliasItems(render?.items, render?.display, this.query()) : [];
  });
  // Uzun listede yalnızca görünen satırlar çizilir
  protected readonly visible = computed(() => getAliasWindow(this.items().length, this.scrollTop()));
  protected readonly options = computed(() => {
    const { start, end } = this.visible();
    return this.items()
      .slice(start, end)
      .map((item, offset) => {
        const index = start + offset;
        const text = getDisplayText(item, this.list()?.render.display);
        return {
          key: `${text}-${index}`,
          item,
          index,
          initials: getInitials(text),
          tone: getAvatarTone(text),
          parts: splitMatchParts(text, this.query()),
        };
      });
  });

  constructor() {
    // effects
    // Liste sonradan kısalırsa vurgu son satırda kalır
    effect(() => {
      const last = Math.max(this.items().length - 1, 0);
      untracked(() => this.navigationIndex.update((index) => Math.min(index, last)));
    });

    // Editörün kendi tıklamaları iframe içindedir; sayfada panel dışına basılınca kapanır
    afterRenderEffect((onCleanup) => {
      const panel = this._panel()?.nativeElement;
      if (!panel) return;

      const handlePointerDown = (event: MouseEvent) => {
        if (!event.composedPath().includes(panel)) this.close();
      };
      document.addEventListener("mousedown", handlePointerDown);
      onCleanup(() => document.removeEventListener("mousedown", handlePointerDown));
    });

    afterRenderEffect(() => {
      const list = this._list()?.nativeElement;
      const index = this.navigationIndex();
      this.caretRect();
      if (list) list.scrollTop = scrollIndexIntoView(list.scrollTop, index, list.clientHeight);
    });

    // Panel çizildikten sonra ölçülüp imlecin altına ya da üstüne yerleşir
    afterRenderEffect((onCleanup) => {
      const caret = this.caretRect();
      const count = this.items().length;
      const panel = this._panel()?.nativeElement;
      const frame = this.frame();
      if (!caret || !panel || !frame) return;

      const panelRect = panel.getBoundingClientRect();
      const { top, left } = frame.getBoundingClientRect();
      this.position.set(
        calculateAliasPanelPosition({
          caret,
          iframe: { top, left },
          panel: {
            width: Math.max(panelRect.width, ALIAS_PANEL_MIN_WIDTH),
            height: panelRect.height || estimateAliasPanelHeight(count),
          },
          viewport: { width: window.innerWidth, height: window.innerHeight },
        }),
      );

      if (OVERLAY.PrefersReducedMotion()) {
        this.isReady.set(true);
        return;
      }
      onCleanup(OVERLAY.AfterPaint(() => this.isReady.set(true)));
    });

    inject(DestroyRef).onDestroy(() => {
      if (this._syncFrame) window.cancelAnimationFrame(this._syncFrame);
      if (this._scrollFrame) window.cancelAnimationFrame(this._scrollFrame);
    });
  }

  // methods
  private close() {
    this._target = null;
    this.caretRect.set(null);
    this.query.set("");
    this.navigationIndex.set(0);
    this.scrollTop.set(0);
    this.position.set(null);
    this.isReady.set(false);
  }

  private insertItem(item: T) {
    const render = this.list()?.render;
    const doc = this.frameDocument();
    const selection = doc?.getSelection();
    const node = selection?.anchorNode?.nodeType === Node.TEXT_NODE ? selection.anchorNode : this._target;
    if (!render || !doc || !selection?.rangeCount || node?.nodeType !== Node.TEXT_NODE) return;

    const trigger = this.triggerKey();
    const match = getTriggerQuery(node.textContent ?? "", trigger);
    if (!match) return;

    const range = selection.getRangeAt(0).cloneRange();
    range.setStart(node, match.atIndex);
    range.setEnd(node, match.atIndex + trigger.length + match.query.length);
    selection.removeAllRanges();
    selection.addRange(range);

    // DOM'a doğrudan yazmak tarayıcının geri alma geçmişini bozar; komutla eklenir
    const tag = escapeHtml(getDisplayText(item, render.display));
    doc.execCommand(
      "insertHTML",
      false,
      `<span data-tag="${tag}" class="har-alias-token">${escapeHtml(trigger)}${tag}</span> \u200B`,
    );
    doc.body.focus();

    this.close();
  }

  private syncPanel() {
    const selection = this.frameDocument()?.getSelection();
    const node = selection?.anchorNode;

    // Var olan bir etiketin içindeyken liste açılmaz
    const isText = node?.nodeType === Node.TEXT_NODE && !node.parentElement?.dataset["tag"];
    const match =
      this.list() && !this.disabled() && selection?.rangeCount && isText
        ? getTriggerQuery(node.textContent ?? "", this.triggerKey())
        : null;

    if (!match || !selection || !node) {
      if (this.isOpen()) this.close();
      return;
    }

    const range = selection.getRangeAt(0).cloneRange();
    range.setStart(node, match.atIndex);
    range.collapse(true);

    this._target = node;
    this.caretRect.set(range.getBoundingClientRect());
    if (this.query() === match.query) return;

    this.query.set(match.query);
    this.navigationIndex.set(0);
    this.scrollTop.set(0);
    const list = this._list()?.nativeElement;
    if (list) list.scrollTop = 0;
  }

  scheduleSync() {
    if (!this.list() || this._syncFrame) return;

    this._syncFrame = window.requestAnimationFrame(() => {
      this._syncFrame = 0;
      this.syncPanel();
    });
  }

  /** Tuş panele aitse uygular ve true döner. */
  handleKeyDown(event: KeyboardEvent): boolean {
    if (!this.isOpen()) return false;

    const { key } = event;
    if (key === "ArrowDown" || key === "ArrowUp") {
      const step = key === "ArrowDown" ? 1 : -1;
      this.navigationIndex.update((index) => wrapIndex(index + step, this.items().length));
    } else if (key === "Enter" || key === "Tab") {
      const item = this.items().at(this.navigationIndex());
      if (!item) return true;
      this.insertItem(item);
    } else if (key === "Escape") {
      this.close();
    } else {
      return false;
    }

    event.preventDefault();
    return true;
  }

  protected handleMouseDown(event: MouseEvent, item: T) {
    event.preventDefault();
    event.stopPropagation();
    this.insertItem(item);
  }

  protected handleScroll(event: Event) {
    const top = (event.currentTarget as HTMLElement).scrollTop;
    if (this._scrollFrame) window.cancelAnimationFrame(this._scrollFrame);
    this._scrollFrame = window.requestAnimationFrame(() => {
      this._scrollFrame = 0;
      this.scrollTop.set(top);
    });
  }
}
