import { HarAvatar } from "./Avatar";
import { HarAvatarGroup } from "./group";

/** Avatar ve grubu tek satırda: `imports: [HAR_AVATAR]`. */
const HAR_AVATAR = [HarAvatar, HarAvatarGroup] as const;

export { HAR_AVATAR, HarAvatar, HarAvatarGroup };
