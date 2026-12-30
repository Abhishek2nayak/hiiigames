/** The pages of the documentation, in reading order. */
export const DOCS = [
  ["start", "Start here", "From an empty folder to a game that is ready to upload"],
  ["sdk", "SDK", "Every call, what it answers and when to use it"],
  ["engines", "Engines", "Export settings for Unity, Godot, Phaser, Construct and GameMaker"],
  ["requirements", "Requirements", "File types, sizes, and what the check looks at"],
  ["testing", "Testing", "On your own computer, in the preview, and on a phone"],
  ["review", "Review", "What a reviewer looks for, and what happens afterwards"],
] as const;
export type DocId = (typeof DOCS)[number][0];
