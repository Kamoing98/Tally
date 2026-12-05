import { categoryMeta } from "../lib/categories";
import type { ActionCategory } from "../lib/types";

export default function CategoryDot({ category }: { category: ActionCategory }) {
  const m = categoryMeta(category);
  return (
    <span className="cat">
      <span className="dot" style={{ background: m.color }} aria-hidden="true" />
      {m.label}
    </span>
  );
}
