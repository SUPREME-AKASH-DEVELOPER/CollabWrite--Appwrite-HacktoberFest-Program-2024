/** Ways to begin. Each one is a few lines written into a new page. */
type Line = ["heading" | "paragraph" | "task", string];
export const STARTS: { key: string; name: string; about: string; title: string; lines: Line[] }[] = [
  { key: "blank", name: "Blank page", about: "Just paper", title: "", lines: [] },
  { key: "notes", name: "Meeting notes", about: "Who came, what was said, who does what", title: "Meeting notes", lines: [["heading", "Who’s here"], ["paragraph", ""], ["heading", "What we said"], ["paragraph", ""], ["heading", "What happens next"], ["task", ""]] },
  { key: "plan", name: "A plan", about: "Where you’re going and the steps", title: "The plan", lines: [["heading", "What we want"], ["paragraph", ""], ["heading", "Steps"], ["task", ""], ["task", ""], ["heading", "What could go wrong"], ["paragraph", ""]] },
  { key: "letter", name: "A letter", about: "To someone, from both of you", title: "A letter", lines: [["paragraph", "Dear "], ["paragraph", ""], ["paragraph", "With love,"], ["paragraph", ""]] },
];
