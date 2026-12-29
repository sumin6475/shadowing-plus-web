// Small stroke icons for the Phrase Bank surface. Self-contained (16px, inherit
// currentColor) so the page has no cross-component icon dependency.

type P = { width?: number; height?: number };
const base = (w = 16, h = 16) => ({
  width: w,
  height: h,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export const NoteIcon = ({ width, height }: P) => (
  <svg {...base(width, height)}><path d="M4 5h16M4 12h16M4 19h10" /></svg>
);
export const PencilIcon = ({ width, height }: P) => (
  <svg {...base(width, height)}><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
);
export const TrashIcon = ({ width, height }: P) => (
  <svg {...base(width, height)}><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" /></svg>
);
export const PlusIcon = ({ width, height }: P) => (
  <svg {...base(width, height)}><path d="M12 5v14M5 12h14" /></svg>
);
export const SearchIcon = ({ width, height }: P) => (
  <svg {...base(width, height)}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
);
export const ChevronDownIcon = ({ width, height }: P) => (
  <svg {...base(width ?? 14, height ?? 14)}><path d="m6 9 6 6 6-6" /></svg>
);
