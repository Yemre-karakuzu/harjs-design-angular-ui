export type AlertTextPart = { text: string; emphasized: boolean };

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Metni, vurgulanacak terimlerin geçtiği yerlerden böler. */
export const splitEmphasis = (text: string, terms?: string[]): AlertTextPart[] => {
  const unique = [...new Set((terms ?? []).filter((term) => term.length > 0))];
  if (!unique.length) return [{ text, emphasized: false }];

  // Uzun terim önce denenir; kısa olan onun içinden bir parçayı kapmasın
  const pattern = unique
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join("|");

  return text
    .split(new RegExp(`(${pattern})`, "gi"))
    .filter((part) => part !== "")
    .map((part) => ({
      text: part,
      emphasized: unique.some((term) => term.toLocaleLowerCase() === part.toLocaleLowerCase()),
    }));
};
