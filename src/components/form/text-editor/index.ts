import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type { OnDestroy } from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import "../../../assets/css/components/form/text-editor/styles.css";
import {
  EDITOR_DEFAULT_HEIGHT,
  EDITOR_MIN_HEIGHT,
  EDITOR_RESIZE_STEP,
  TOOL_BLOCKS,
  TOOL_COMMANDS,
  clampEditorHeight,
  escapeHtml,
  getCharacterCount,
  isEmptyHtml,
  resolveTaggedItems,
  resolveTools,
  wrapIndex,
} from "./helpers";
import type { TextEditorAction } from "./helpers";
import { applyIframeTheme, ensureSelection, getSelectedElement, getTagNames } from "./document";
import { normalizeLinkUrl, sanitizeHtml, sanitizePaste, serializeContent } from "./sanitize";
import { HarTextEditorMentions } from "./Mentions";
import { HarButton } from "../button";
import { HarInput } from "../input/Input";
import { HarTooltip } from "../../feedback/tooltip";
import { HarIcon } from "../../icons";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import type ITextEditorLocale from "../../../libs/core/application/locales/text-editor/ITextEditorLocale";
import TextEditorTR from "../../../libs/core/application/locales/text-editor/tr";
import TextEditorEN from "../../../libs/core/application/locales/text-editor/en";
import type { Icons } from "../../../libs/infrastructure/types";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

// Yazarken her harfte değil, duraksayınca bildirilir (ms)
const CHANGE_DELAY = 500;

const TOOLS: Record<TextEditorAction, { icon: Icons; label: keyof ITextEditorLocale; shortcut?: string }> = {
  undo: { icon: "ArrowUUpLeft", label: "TextEditor.Undo", shortcut: "Z" },
  redo: { icon: "ArrowUUpRight", label: "TextEditor.Redo" },
  heading1: { icon: "TextHOne", label: "TextEditor.Heading1" },
  heading2: { icon: "TextHTwo", label: "TextEditor.Heading2" },
  heading3: { icon: "TextHThree", label: "TextEditor.Heading3" },
  bold: { icon: "Bold", label: "TextEditor.Bold", shortcut: "B" },
  italic: { icon: "Italic", label: "TextEditor.Italic", shortcut: "I" },
  underline: { icon: "Underline", label: "TextEditor.Underline", shortcut: "U" },
  strikethrough: { icon: "Strikethrough", label: "TextEditor.Strikethrough" },
  bulletList: { icon: "BulletList", label: "TextEditor.BulletedList" },
  numberList: { icon: "NumberList", label: "TextEditor.NumberedList" },
  quote: { icon: "Quotes", label: "TextEditor.Quote" },
  alignLeft: { icon: "TextAlingLeft", label: "TextEditor.AlignLeft" },
  alignCenter: { icon: "TextAlingCenter", label: "TextEditor.AlignCenter" },
  alignRight: { icon: "TextAlingRight", label: "TextEditor.AlignRight" },
  link: { icon: "LinkSimple", label: "TextEditor.Link", shortcut: "K" },
};

interface Link {
  url: string;
  exists: boolean;
  invalid: boolean;
}

@Component({
  selector: "har-text-editor",
  imports: [HarButton, HarIcon, HarInput, HarTextEditorMentions, HarTooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarTextEditor), multi: true }],
  host: {
    "[class]": "_wrapperClassName()",
    // Bu nitelikler kök yerine alana gider
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
    "[attr.height]": "null",
  },
  template: `
    <div class="har-text-editor">
      @if (placeholder()) {
        <label (click)="focus()">{{ validation() ? "* " : "" }}{{ placeholder() }}</label>
      }

      <div class="field">
        @if (actions().length > 0) {
          <div
            #toolbarElement
            class="toolbar"
            role="toolbar"
            [attr.aria-label]="t('TextEditor.Toolbar')"
            [attr.aria-disabled]="isDisabled() || null"
            (keydown)="handleToolbarKeyDown($event)"
          >
            @for (item of toolItems(); track item.key) {
              @if (item.tool === null) {
                <span class="divider" aria-hidden="true"></span>
              } @else {
                <har-tooltip [text]="item.hint">
                  <ng-template #graphic><svg [harIcon]="item.icon"></svg></ng-template>
                  <button
                    harButton
                    variant="borderless"
                    color="gray"
                    size="sm"
                    shape="square"
                    [icon]="{ element: graphic }"
                    [class.is-active]="item.isActive"
                    [attr.data-tool]="item.tool"
                    [attr.tabindex]="!isDisabled() && item.tool === tabStop() ? 0 : -1"
                    [attr.aria-label]="item.label"
                    [attr.aria-pressed]="item.isHistory ? null : item.isActive"
                    [attr.aria-disabled]="isDisabled() || item.isUnavailable || null"
                    (focus)="focusedTool.set(item.tool)"
                    (mousedown)="$event.preventDefault()"
                    (click)="handleTool(item.tool, $event)"
                  ></button>
                </har-tooltip>
              }
            }
          </div>
        }

        @if (link(); as current) {
          <div class="link-bar" role="group" [attr.aria-label]="t('TextEditor.Link')">
            <div class="link-input">
              <har-input
                #linkInput
                size="sm"
                [placeholder]="t('TextEditor.Link.Url')"
                [aria-label]="t('TextEditor.Link.Url')"
                [aria-describedby]="current.invalid ? linkErrorId : undefined"
                [attributes]="{ 'aria-invalid': current.invalid }"
                [color]="current.invalid ? 'red' : 'gray'"
                [value]="current.url"
                (valueChange)="link.set({ url: $event, exists: current.exists, invalid: false })"
                (keydown)="handleLinkKeyDown($event)"
              />
            </div>
            <button harButton size="sm" (click)="applyLink()">{{ t("TextEditor.Link.Apply") }}</button>
            @if (current.exists) {
              <button harButton size="sm" variant="borderless" color="red" (click)="removeLink()"
                >{{ t("TextEditor.Link.Remove") }}</button
              >
            }
            <button harButton size="sm" variant="borderless" color="gray" (click)="closeLink()"
              >{{ t("TextEditor.Link.Cancel") }}</button
            >
            @if (current.invalid) {
              <span [id]="linkErrorId" class="har-validation-text" role="alert">{{
                t("TextEditor.Link.Invalid")
              }}</span>
            }
          </div>
        }

        <iframe
          #frame
          [class.focused]="isFocused()"
          [attr.name]="name()"
          [title]="label()"
          [attr.height]="height()"
          [style.height.px]="editorHeight()"
          (load)="connect()"
        ></iframe>

        @if (counter(); as counter) {
          <div class="counter" [class.is-over]="counter.isOver">{{ counter.text }}</div>
        }

        <div
          class="resize"
          role="separator"
          aria-orientation="horizontal"
          [attr.aria-label]="t('TextEditor.Resize')"
          [attr.aria-valuemin]="MIN_HEIGHT"
          [attr.aria-valuenow]="currentHeight()"
          [attr.tabindex]="isDisabled() ? -1 : 0"
          (mousedown)="handleMouseDown()"
          (keydown)="handleResizeKeyDown($event)"
        ></div>
      </div>

      @if (validation()?.text) {
        <span class="har-validation-text">{{ validation()?.text }}</span>
      }
    </div>

    <har-text-editor-mentions
      [list]="dynamicList()"
      [disabled]="isDisabled()"
      [frame]="frame"
      [frameDocument]="frameDocument()"
      [locale]="config()?.locale"
    />
  `,
})
export class HarTextEditor<T extends object = object> extends HarControl<string> implements OnDestroy {
  /** HTML; boş içerikte boş metin. */
  readonly value = model<string>();
  readonly dynamicList = input<IProps<T>["dynamicList"]>();
  readonly name = input<IProps["name"]>();
  readonly placeholder = input<IProps["placeholder"]>();
  readonly height = input<IProps["height"]>();
  readonly toolbar = input<IProps["toolbar"]>(true);
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("gray");
  readonly border = input<IProps["border"]>({ radius: "4" });
  readonly validation = input<IProps["validation"]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly config = input<IProps["config"]>();
  /** İçerikteki etiketlerin öğeleri değişince çalışır. */
  readonly tagged = output<T[]>();

  // refs
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _frame = viewChild.required<ElementRef<HTMLIFrameElement>>("frame");
  private readonly _toolbar = viewChild<ElementRef<HTMLElement>>("toolbarElement");
  private readonly _linkInput = viewChild<HarInput>("linkInput");
  private readonly _mentions = viewChild.required<HarTextEditorMentions<T>>(HarTextEditorMentions);
  private _linkRange: Range | null = null;
  private _changeTimer: ReturnType<typeof setTimeout> | undefined;
  private _observer: MutationObserver | null = null;
  private _disconnect: (() => void) | null = null;
  // Dışarıyla paylaşılan son içerik: kendi değişikliğimiz value olarak dönünce editör yeniden yazılmaz
  private _lastHtml = "";
  private _tagged: T[] = [];

  // states
  protected readonly frameDocument = signal<Document | null>(null);
  protected readonly isFocused = signal(false);
  protected readonly editorHeight = signal<number | undefined>(undefined);
  private readonly characterCount = signal(0);
  private readonly activeTools = signal<TextEditorAction[]>([]);
  private readonly unavailableTools = signal<TextEditorAction[]>(["undo", "redo"]);
  protected readonly focusedTool = signal<TextEditorAction | null>(null);
  protected readonly link = signal<Link | null>(null);

  // hooks
  protected readonly linkErrorId = UID.Next("har-text-editor-link-error");
  protected readonly t = useTranslation<ITextEditorLocale>(() => this.config()?.locale, {
    tr: TextEditorTR,
    en: TextEditorEN,
  }).t;

  // variables
  protected readonly MIN_HEIGHT = EDITOR_MIN_HEIGHT;
  private readonly tools = computed(() => resolveTools(this.toolbar()));
  protected readonly actions = computed(() =>
    this.tools().filter((tool): tool is TextEditorAction => tool !== "divider"),
  );
  protected readonly toolItems = computed(() =>
    this.tools().map((tool, index) => {
      if (tool === "divider") return { key: `divider-${this.tools()[index - 1]}`, tool: null };

      const { icon, label: labelKey, shortcut } = TOOLS[tool];
      const label = this.t(labelKey);
      return {
        key: tool,
        tool,
        icon,
        label,
        hint: shortcut ? `${label} (${Utils.GetOSShortCutIcons()} + ${shortcut})` : label,
        isHistory: tool === "undo" || tool === "redo",
        isActive: this.activeTools().includes(tool) || (tool === "link" && this.link() !== null),
        isUnavailable: this.unavailableTools().includes(tool),
      };
    }),
  );
  // Araç çubuğu tek Tab durağıdır; araçlar arasında ok tuşlarıyla gezilir
  protected readonly tabStop = computed(() => {
    const focused = this.focusedTool();
    return focused && this.actions().includes(focused) ? focused : this.actions()[0];
  });
  protected readonly label = computed(() => this.placeholder() || this.t("TextEditor.Label"));
  protected readonly currentHeight = computed(() => this.editorHeight() ?? this.height() ?? EDITOR_DEFAULT_HEIGHT);
  protected readonly counter = computed(() => {
    const counter = this.config()?.counter;
    if (!counter) return null;

    const max = typeof counter === "object" ? counter.max : undefined;
    const count = this.characterCount();
    return max === undefined
      ? { isOver: false, text: this.t("TextEditor.Counter", count) }
      : { isOver: count > max, text: this.t("TextEditor.Counter.Max", count, max) };
  });
  protected readonly _wrapperClassName = computed(() =>
    [
      "har-text-editor-wrapper",
      ...Utils.GetClassName(
        this.variant(),
        undefined,
        this.validation()?.text ? "red" : this.color(),
        this.border(),
      ),
      this.isDisabled() ? "disabled" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );

  constructor() {
    super();

    // effects
    useValidationScroll(() => this._host, this.validation);
    afterNextRender(() => this.connect());

    // Dışarıdan gelen değeri editöre yazar; kendi yayınladığımız içerik için çalışmaz
    effect(() => {
      this.value();
      const doc = this.frameDocument();
      if (doc) untracked(() => this.writeContent(doc));
    });

    effect(() => {
      const isDisabled = this.isDisabled();
      const doc = this.frameDocument();
      if (doc) doc.designMode = isDisabled ? "off" : "on";
      if (isDisabled) this.link.set(null);
    });

    // iframe içinden dışarıdaki etikete id ile bağlanılamaz; ad ve hata metni doğrudan yazılır
    effect(() => {
      const doc = this.frameDocument();
      if (!doc) return;

      const { body, documentElement } = doc;
      const error = this.validation()?.text;
      documentElement.lang = document.documentElement.lang;
      body.setAttribute("role", "textbox");
      body.setAttribute("aria-multiline", "true");
      body.setAttribute("aria-label", this.label());
      body.setAttribute("aria-disabled", String(this.isDisabled()));
      body.setAttribute("aria-invalid", String(Boolean(error)));
      if (error) body.setAttribute("aria-description", error);
      else body.removeAttribute("aria-description");
    });

    // Öneri listesi sonradan yüklenirse içerikteki etiketler öğelerle eşleşir
    effect(() => {
      const items = this.dynamicList()?.render?.items;
      const doc = this.frameDocument();
      if (items && doc) untracked(() => this.syncContent(doc));
    });

    // Bağlantı alanı açılınca doğrudan adres yazılabilsin
    afterRenderEffect(() => this._linkInput()?.focus());

    // Tema değişince token değerleri iframe'e yeniden kopyalanır
    effect((onCleanup) => {
      const doc = this.frameDocument();
      const color = this.dynamicList()?.color;
      if (!doc) return;

      const applyTheme = () => applyIframeTheme(doc, color);
      const observer = new MutationObserver(applyTheme);
      const media = window.matchMedia("(prefers-color-scheme: dark)");

      applyTheme();
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
      media.addEventListener("change", applyTheme);
      onCleanup(() => {
        observer.disconnect();
        media.removeEventListener("change", applyTheme);
      });
    });
  }

  ngOnDestroy() {
    this.flushChange();
    this._disconnect?.();
  }

  // methods
  writeValue(value: string | null | undefined) {
    this.value.set(value ?? "");
  }

  focus() {
    this.frameDocument()?.body.focus();
  }

  // methods -> Content
  private emitChange(doc: Document) {
    clearTimeout(this._changeTimer);
    this._changeTimer = undefined;

    const content = serializeContent(doc.body);
    const html = isEmptyHtml(content) ? "" : content;
    if (html === this._lastHtml) return;

    this._lastHtml = html;
    this.value.set(html);
    this.notify(html);
  }

  // Bekleyen değişikliği hemen yayınla: kaydet düğmesine basan kullanıcı son yazdığını kaybetmesin
  private flushChange() {
    const doc = this.frameDocument();
    if (this._changeTimer !== undefined && doc) this.emitChange(doc);
  }

  private syncContent(doc: Document) {
    this.characterCount.set(getCharacterCount(doc.body.textContent));

    const render = this.dynamicList()?.render;
    if (!render) return;
    // Etiketler içerikten okunur; böylece başlangıç değeri, geri alma ve kesme de listeye yansır
    const tagged = resolveTaggedItems(getTagNames(doc), render.items, render.display, this._tagged);
    if (tagged === this._tagged) return;

    this._tagged = tagged;
    this.tagged.emit(tagged);
  }

  // Seçili araç, imlecin bulunduğu metnin biçiminden türetilir
  private syncTools(doc: Document) {
    const element = getSelectedElement(doc);
    const query = (method: "queryCommandState" | "queryCommandEnabled", command: string) => {
      try {
        return doc[method](command);
      } catch {
        return false;
      }
    };

    const active = (Object.keys(TOOLS) as TextEditorAction[]).filter((tool) => {
      if (tool === "undo" || tool === "redo") return false;
      // Bağlantının kendi alt çizgisi "altı çizili" biçimi sayılmaz
      if (tool === "underline" && element?.closest("a")) return Boolean(element.closest("u"));

      const selector = tool === "link" ? "a" : TOOL_BLOCKS[tool];
      return selector ? Boolean(element?.closest(selector)) : query("queryCommandState", TOOL_COMMANDS[tool] ?? tool);
    });
    const unavailable = (["undo", "redo"] as const).filter((tool) => !query("queryCommandEnabled", tool));

    if (active.join() !== this.activeTools().join()) this.activeTools.set(active);
    if (unavailable.join() !== this.unavailableTools().join()) this.unavailableTools.set(unavailable);
  }

  private writeContent(doc: Document) {
    const html = this.value() ?? "";
    if (html === this._lastHtml) return;

    clearTimeout(this._changeTimer);
    this._changeTimer = undefined;
    this._lastHtml = html;
    doc.body.replaceChildren(...Array.from(sanitizeHtml(html).childNodes));
    // Bu yazma kullanıcı değişikliği değildir, dışarı bildirilmez
    this._observer?.takeRecords();
    this.syncContent(doc);
    this.syncTools(doc);
  }

  // methods -> Link
  private openLink() {
    const doc = this.frameDocument();
    if (!doc || this.isDisabled()) return;

    ensureSelection(doc);
    const selection = doc.getSelection();
    const anchor = getSelectedElement(doc)?.closest("a");
    // Odak adres alanına geçince seçim kaybolabilir; uygulanacağı yer saklanır
    const range = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : doc.createRange();
    if (anchor) range.selectNodeContents(anchor);

    this._linkRange = range;
    this.link.set({ url: anchor?.getAttribute("href") ?? "", exists: Boolean(anchor), invalid: false });
  }

  protected closeLink() {
    this._linkRange = null;
    this.link.set(null);
    this.focus();
  }

  private restoreLinkRange() {
    const doc = this.frameDocument();
    const range = this._linkRange;
    if (!doc || !range) return null;

    doc.body.focus();
    const selection = doc.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    return { doc, range };
  }

  protected applyLink() {
    const link = this.link();
    if (!link) return;

    const url = normalizeLinkUrl(link.url);
    if (!url) {
      this.link.set({ ...link, invalid: true });
      return;
    }

    const target = this.restoreLinkRange();
    if (!target) return;

    if (target.range.collapsed) {
      const text = escapeHtml(link.url.trim());
      target.doc.execCommand("insertHTML", false, `<a href="${escapeHtml(url)}">${text}</a>`);
    } else {
      target.doc.execCommand("createLink", false, url);
    }

    this.closeLink();
  }

  protected removeLink() {
    this.restoreLinkRange()?.doc.execCommand("unlink", false);
    this.closeLink();
  }

  protected handleLinkKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" && event.key !== "Escape") return;

    // Editör bir form ya da modal içindeyse form gönderilmesin, modal kapanmasın
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Enter") this.applyLink();
    else this.closeLink();
  }

  // methods -> Toolbar
  protected handleTool(tool: TextEditorAction, event: MouseEvent) {
    const doc = this.frameDocument();
    if (this.isDisabled() || !doc || this.unavailableTools().includes(tool)) return;

    if (tool === "link") {
      if (this.link()) this.closeLink();
      else this.openLink();
      return;
    }

    // Fareyle tıklamada yazmaya devam edilir; klavyede (detail 0) odak araç çubuğunda kalır
    if (event.detail !== 0) doc.body.focus();
    ensureSelection(doc);

    const block = TOOL_BLOCKS[tool];
    if (block) {
      const isActive = getSelectedElement(doc)?.closest(block);
      doc.execCommand("formatBlock", false, isActive ? "<p>" : `<${block}>`);
    } else {
      doc.execCommand(TOOL_COMMANDS[tool] ?? tool, false);
    }

    this.syncTools(doc);
  }

  protected handleToolbarKeyDown(event: KeyboardEvent) {
    const buttons = Array.from(
      this._toolbar()?.nativeElement.querySelectorAll<HTMLButtonElement>("button[data-tool]") ?? [],
    );
    const current = buttons.indexOf(event.target as HTMLButtonElement);
    if (current === -1) return;

    const next = {
      ArrowRight: wrapIndex(current + 1, buttons.length),
      ArrowLeft: wrapIndex(current - 1, buttons.length),
      Home: 0,
      End: buttons.length - 1,
    }[event.key];
    if (next === undefined) return;

    event.preventDefault();
    buttons[next]?.focus();
  }

  // methods -> Editor
  private readonly handlePaste = (event: ClipboardEvent) => {
    const doc = this.frameDocument();
    const html = event.clipboardData?.getData("text/html");
    // Düz metin ve görsel dosyası yapıştırmayı tarayıcı doğru yönetir
    if (!doc || !html || this.isDisabled()) return;

    event.preventDefault();
    doc.execCommand("insertHTML", false, sanitizePaste(html));
  };

  private readonly handleEditorKeyDown = (event: KeyboardEvent) => {
    const doc = this.frameDocument();
    if (!doc || event.isComposing) return;

    const { key } = event;
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && key.toLowerCase() === "k") {
      // Araç gösterilmiyorsa kısayol tarayıcıya bırakılır
      if (!this.actions().includes("link")) return;
      event.preventDefault();
      this.openLink();
      return;
    }

    if (this._mentions().handleKeyDown(event)) return;

    if (key === "Enter" && !event.shiftKey) {
      const quote = getSelectedElement(doc)?.closest("blockquote");
      // Listelerdeki gibi: boş alıntı satırında Enter alıntıdan çıkar
      if (quote && isEmptyHtml(quote.innerHTML)) {
        event.preventDefault();
        doc.execCommand("formatBlock", false, "<p>");
      }
      return;
    }

    if (!this.dynamicList() || (key !== "Backspace" && key !== "Delete")) return;

    const selection = doc.getSelection();
    const tag = selection?.anchorNode?.parentElement;
    // Seçili metnin silinmesini tarayıcı yönetir; etiket listesi içerikten güncellenir
    if (!selection?.isCollapsed || tag?.tagName !== "SPAN" || !tag.dataset["tag"]) return;

    // İmleç etiketin içindeyken tek harf değil etiketin tamamı silinir
    event.preventDefault();
    const range = doc.createRange();
    range.selectNode(tag);
    selection.removeAllRanges();
    selection.addRange(range);
    doc.execCommand("delete", false);
  };

  // methods -> Resize
  private resizeBy(delta: number) {
    const height = this.editorHeight() ?? this._frame().nativeElement.offsetHeight;
    this.editorHeight.set(clampEditorHeight(height + delta));
  }

  protected handleMouseDown() {
    if (this.isDisabled()) return;

    // iframe'in üstünden geçen fare olayları sayfaya ulaşmaz; sürükleme boyunca önüne saydam bir katman konur
    const layer = document.createElement("div");
    layer.classList.add("har-text-editor--block-item");
    this._host.appendChild(layer);

    const handleMove = (event: MouseEvent) => this.resizeBy(event.movementY);
    window.addEventListener("mousemove", handleMove);
    window.addEventListener(
      "mouseup",
      () => {
        layer.remove();
        window.removeEventListener("mousemove", handleMove);
      },
      { once: true },
    );
  }

  protected handleResizeKeyDown(event: KeyboardEvent) {
    if (this.isDisabled() || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;

    event.preventDefault();
    this.resizeBy(event.key === "ArrowDown" ? EDITOR_RESIZE_STEP : -EDITOR_RESIZE_STEP);
  }

  // methods -> Setup
  protected connect() {
    const doc = this._frame().nativeElement.contentDocument;
    // Firefox boş belgeyi yüklenince yeniler, iframe taşınınca da belge değişir; aynı belge ikinci kez kurulmaz
    if (!doc || doc === this.frameDocument()) return;

    this._disconnect?.();
    this._lastHtml = "";
    doc.designMode = this.isDisabled() ? "off" : "on";
    // Enter ile açılan satırlar <div> yerine <p> olur
    doc.execCommand("defaultParagraphSeparator", false, "p");

    const observer = new MutationObserver((records) => {
      // body'nin kendi nitelikleri (aria-label vb.) içerik değildir
      if (records.every((record) => record.type === "attributes" && record.target === doc.body)) return;

      this.syncContent(doc);
      if (this.isDisabled()) return;
      clearTimeout(this._changeTimer);
      this._changeTimer = setTimeout(() => this.emitChange(doc), CHANGE_DELAY);
    });
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
      characterData: true,
      // Hizalama ve bağlantı adresi yalnızca nitelik değiştirir
      attributes: true,
    });
    this._observer = observer;

    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const handleSelection = () => {
      this._mentions().scheduleSync();
      this.syncTools(doc);
    };
    const handleBlur = () => {
      this.isFocused.set(false);
      this.flushChange();
      this.markTouched();
    };

    doc.addEventListener("selectionchange", handleSelection, options);
    doc.body.addEventListener("input", handleSelection, options);
    doc.body.addEventListener("keydown", this.handleEditorKeyDown, options);
    doc.body.addEventListener("paste", this.handlePaste, options);
    doc.body.addEventListener("focus", () => this.isFocused.set(true), options);
    doc.body.addEventListener("blur", handleBlur, options);

    this._disconnect = () => {
      observer.disconnect();
      listeners.abort();
    };

    // Değer, belge kurulunca effect ile yazılır
    this.frameDocument.set(doc);
  }
}
