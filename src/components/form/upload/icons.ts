import type { Icons, MimeTypes } from "../../../libs/infrastructure/types";
import Utils from "../../../libs/infrastructure/shared/Utils";

const MIME_ICON: Record<string, Icons> = {
  image: "FileImage",
  document: "FileTypeDoc",
  spreadsheet: "FileTypeXls",
  presentation: "FileTypePptx",
  archive: "FileTypeZip",
  text: "FileTypeTxt",
  json: "FileTypeJson",
  xml: "FileCode",
  video: "FileVideo",
  audio: "FileAudio",
};

/** MIME türünden görüntülenecek dosya ikonunu belirler. */
export const getFileIcon = (mimeType: string): Icons => {
  if (!mimeType) return "File";

  // Kategori eşlemesinden önce bilinen özel türler
  if (mimeType === "image/svg+xml") return "FileSvg";
  if (mimeType === "application/pdf") return "FileTypePdf";
  if (mimeType === "text/csv") return "FileTypeCsv";
  if (mimeType === "text/html") return "FileTypeHtml";

  return MIME_ICON[Utils.GetFileTypeInformation(mimeType as MimeTypes).category] ?? "File";
};

export const getReadableType = (file: File): string =>
  Utils.GetFileTypeInformation(file.type as MimeTypes).readableType;
