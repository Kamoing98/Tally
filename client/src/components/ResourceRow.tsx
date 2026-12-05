import { resourceLabel } from "../lib/categories";
import type { Resource } from "../lib/types";

export default function ResourceRow({
  resource,
  onToggle,
  removeLabel,
}: {
  resource: Resource;
  onToggle: (r: Resource) => void;
  removeLabel?: boolean; // reading list shows "Remove" instead of "Saved"
}) {
  const saved = resource.bookmarked;
  const label = removeLabel ? "Remove" : saved ? "Saved" : "Save";
  return (
    <li className="row resource">
      <div className="grow">
        <a href={resource.url} target="_blank" rel="noopener noreferrer" className="row-title">
          {resource.title}
        </a>
        <p className="muted">{resource.description}</p>
        <span className="meta">{resourceLabel(resource.category)}</span>
      </div>
      <button
        className={`btn ${saved && !removeLabel ? "btn-on" : "btn-quiet"}`}
        aria-pressed={removeLabel ? undefined : saved}
        aria-label={`${label}: ${resource.title}`}
        onClick={() => onToggle(resource)}
      >
        {label}
      </button>
    </li>
  );
}
