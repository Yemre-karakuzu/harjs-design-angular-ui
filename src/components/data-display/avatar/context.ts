import { InjectionToken } from "@angular/core";
import type { Signal } from "@angular/core";
import type IProps from "./IProps";

export interface IAvatarGroupContext {
  size: Signal<IProps["size"]>;
  config: Signal<IProps["config"]>;
  /** Avatar `max` sınırının dışında kaldıysa `true` döner. */
  isOverflowing(avatar: unknown): boolean;
}

export const HAR_AVATAR_GROUP = new InjectionToken<IAvatarGroupContext>("har-avatar-group");
