import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from "@angular/core";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/avatar/styles.css";
import { HAR_AVATAR_GROUP } from "./context";
import { getInitials } from "./helpers";
import { HarIcon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IAvatarLocale from "../../../libs/core/application/locales/avatar/IAvatarLocale";
import AvatarEN from "../../../libs/core/application/locales/avatar/en";
import AvatarTR from "../../../libs/core/application/locales/avatar/tr";
import Utils from "../../../libs/infrastructure/shared/Utils";

// Kullanıcı ikonu Sm 12 / Md 16 / Lg 20px.
const ICON_SIZE = { sm: 12, md: 16, lg: 20 } as const;

@Component({
  selector: "har-avatar",
  imports: [HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "img",
    "[class]": "_avatarClassName()",
    "[attr.aria-label]": "label() || null",
    "[attr.name]": "null",
    "[style.display]": "group?.isOverflowing(this) ? 'none' : null",
  },
  template: `
    @switch (content()) {
      @case ("photo") {
        <img [src]="src()" alt="" (error)="failed.set(true)" />
      }
      @case ("initials") {
        <span class="initials" aria-hidden="true">{{ text() }}</span>
      }
      @default {
        <svg harIcon="User" [size]="iconSize()"></svg>
      }
    }
    @if (status(); as status) {
      <span class="status" [class]="status" aria-hidden="true"></span>
    }
  `,
})
export class HarAvatar {
  readonly src = input<IProps["src"]>();
  readonly name = input<IProps["name"]>();
  readonly initials = input<IProps["initials"]>();
  /** @default "md" */
  readonly size = input<IProps["size"]>();
  readonly color = input<IProps["color"]>("gray");
  readonly status = input<IProps["status"]>();
  readonly config = input<IProps["config"]>();

  // states
  // Yeni görsel adresi gelince önceki yükleme hatası sıfırlanır
  protected readonly failed = linkedSignal({ source: this.src, computation: () => false });

  // hooks
  protected readonly group = inject(HAR_AVATAR_GROUP, { optional: true });
  private readonly translation = useTranslation<IAvatarLocale>(
    () => (this.config() ?? this.group?.config())?.locale,
    { tr: AvatarTR, en: AvatarEN },
  );

  // variables
  private readonly ownSize = computed(() => this.size() ?? this.group?.size() ?? "md");
  protected readonly iconSize = computed(() => ICON_SIZE[this.ownSize()]);
  protected readonly text = computed(
    () => this.initials() ?? getInitials(this.name(), this.translation.currentLanguage()),
  );
  protected readonly content = computed(() => (this.src() && !this.failed() ? "photo" : this.text() ? "initials" : "icon"));
  protected readonly label = computed(() => {
    const status = this.status();
    return [this.name() ?? this.text(), status ? this.translation.t(`Avatar.Status.${status}`) : undefined]
      .filter(Boolean)
      .join(", ");
  });
  protected readonly _avatarClassName = computed(() =>
    [
      "har-avatar",
      ...Utils.GetClassName(
        undefined,
        undefined,
        this.content() === "photo" ? "gray" : this.color(),
        undefined,
        this.ownSize(),
      ),
      `content-${this.content()}`,
    ].join(" "),
  );
}
