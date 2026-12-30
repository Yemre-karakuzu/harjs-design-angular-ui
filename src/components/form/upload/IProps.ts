import type { MimeTypes, UploadProgress, UploadRequestOption } from "../../../libs/infrastructure/types";
import type {
  IColorProps,
  IDisabledProps,
  ISizeProps,
  IValidationProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

export interface ValidationError {
  fileName: string;
  message: string;
}

/**
 * Seçim değişip dosyalar okununca bildirilir. `formData` ve `base64` yalnızca geçerli dosyaları içerir;
 * en az bir dosya denetimden geçemediyse `isInvalidFileExist` true olur.
 */
export interface IUploadSelection {
  formData: FormData;
  files: File[];
  base64: string[];
  isInvalidFileExist: boolean;
}

interface IProps extends ISizeProps, IColorProps, IValidationProps, IDisabledProps {
  text: string;
  /** Seçili dosyalar (`[(files)]`); `allowedTypes` ya da `maxSize` denetiminden geçemeyenler de listededir. */
  files?: File[];
  allowedTypes?: MimeTypes[];
  /** Dosya başına en büyük boyut (MB). */
  maxSize?: number;
  type?: "list" | "grid" | "dropzone";
  direction?: "row" | "column";
  fullWidth?: boolean;
  multiple?: boolean;
  /** Dosya adına göre yükleme ilerlemesi; isteği üst bileşen yönetiyorsa kullanılır. */
  progress?: UploadProgress;
  /** Verilirse her geçerli dosya için çalışır ve ilerlemeyi bileşen tutar; `progress` kayıtları önceliklidir. */
  request?: (options: UploadRequestOption) => void | Promise<void>;
  config?: { locale?: string };
}

export default IProps;
