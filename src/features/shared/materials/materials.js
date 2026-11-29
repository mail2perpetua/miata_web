// Course material (documents and links) — shared by the professor, admin and student portals.

/** What a material file may be (the API checks extension, type and content). */
export const DOCUMENT_ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.txt';
export const IMAGE_ACCEPT = '.jpg,.jpeg,.png,.webp,.gif';
export const MATERIAL_ACCEPT = `${DOCUMENT_ACCEPT},${IMAGE_ACCEPT}`;
export const MAX_MATERIAL_BYTES = 100 * 1024 * 1024;

/**
 * File materials by type: the Documents and Images tabs of Video Upload upload and list one type each (`fileType` in
 * the API). Links are neither.
 */
export const MATERIAL_FILE_TYPES = {
  document: {
    noun: 'document',
    title: 'Document',
    accept: DOCUMENT_ACCEPT,
    hint: 'PDF, Word, PowerPoint, Excel, ZIP or text · max 100 MB',
  },
  image: {
    noun: 'image',
    title: 'Image',
    accept: IMAGE_ACCEPT,
    hint: 'JPG, PNG, WebP or GIF · max 100 MB',
  },
};

const TYPE_LABELS = [
  [/\.pdf$/i, 'PDF'],
  [/\.docx?$/i, 'Word'],
  [/\.pptx?$/i, 'PowerPoint'],
  [/\.xlsx?$/i, 'Excel'],
  [/\.zip$/i, 'ZIP'],
  [/\.txt$/i, 'Text'],
  [/\.(jpe?g|png|webp|gif)$/i, 'Image'],
];

/** 'PowerPoint', 'PDF' … from a file name; 'Link' for a link material. */
export function materialType(material) {
  if (material.kind === 'link') return 'Link';
  return TYPE_LABELS.find(([re]) => re.test(material.fileName ?? ''))?.[1] ?? 'File';
}

/** The host of a link ('example.org'), or the URL itself when it cannot be parsed. */
export function linkHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
