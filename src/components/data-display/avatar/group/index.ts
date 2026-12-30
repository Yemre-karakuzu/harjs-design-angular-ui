import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  forwardRef,
  input,
  numberAttribute,
} from "@angular/core";
import type IProps from "./IProps";
import "../../../../assets/css/components/data-display/avatar/styles.css";
import { HarAvatar } from "../Avatar";
import { HAR_AVATAR_GROUP } from "../context";
import type { IAvatarGroupContext } from "../context";
import { formatCount, splitAvatars } from "../helpers";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type IAvatarLocale from "../../../../libs/core/application/locales/avatar/IAvatarLocale";
import AvatarEN from "../../../../libs/core/application/locales/avatar/en";
import AvatarTR from "../../../../libs/core/application/locales/avatar/tr";

@Component({
  selector: "har-avatar-group",
  imports: [HarAvatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HAR_AVATAR_GROUP, useExisting: forwardRef(() => HarAvatarGroup) }],
  host: { role: "group", "[class]": "'har-avatar-group size-' + size()" },
  template: `
    <ng-content />
    @if (split().overflow > 0) {
      <har-avatar color="gray" [initials]="'+' + split().overflow" [name]="more()" />
    }
  `,
})
export class HarAvatarGroup implements IAvatarGroupContext {
  readonly size = input<IProps["size"]>("md");
  readonly max = input<number | undefined, unknown>(undefined, {
    transform: (value) => (value == null ? undefined : numberAttribute(value)),
  });
  readonly config = input<IProps["config"]>();

  // refs
  private readonly _avatars = contentChildren(HarAvatar, { descendants: true });

  // hooks
  private readonly translation = useTranslation<IAvatarLocale>(() => this.config()?.locale, {
    tr: AvatarTR,
    en: AvatarEN,
  });

  // variables
  protected readonly split = computed(() => splitAvatars(this._avatars().length, this.max()));
  protected readonly more = computed(() => formatCount(this.translation.t("Avatar.More"), this.split().overflow));

  // methods
  isOverflowing(avatar: unknown) {
    return this._avatars().findIndex((item) => item === avatar) >= this.split().visible;
  }
}
