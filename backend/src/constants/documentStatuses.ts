export const documentStatusLabels = {
  REFER_TO_COMMITTEE: "Refer to Committee",
  NOTED: "Noted",
  RETURNED_FOR_ENHANCEMENT: "Returned for Enhancement",
  PASSAGE_OF_ORDINANCE: "Passage of Ordinance",
  PASSAGE_OF_RESOLUTION: "Passage of Resolution",
  FIRST_READING: "First Reading",
  SECOND_READING: "Second Reading",
  THIRD_AND_FINAL_READING: "Third and Final Reading",
} as const;

export type DocumentStatus = keyof typeof documentStatusLabels;

export const isDocumentStatus = (value: unknown): value is DocumentStatus =>
  typeof value === "string" &&
  Object.prototype.hasOwnProperty.call(documentStatusLabels, value);
