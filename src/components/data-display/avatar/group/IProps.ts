import type { AvatarSize } from "../IProps";

interface IProps {
  /** Tüm avatarlara uygulanır; avatarın kendi değeri önceliklidir. */
  size?: AvatarSize;
  /** En fazla kaç avatar görüneceği; kalanlar `+N` avatarında sayılır. */
  max?: number;
  config?: {
    locale?: string;
  };
}

export default IProps;
