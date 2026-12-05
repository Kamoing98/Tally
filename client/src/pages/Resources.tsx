import { useEffect, useState } from "react";
import Empty from "../components/Empty";
import ResourceRow from "../components/ResourceRow";
import { api, messageOf } from "../lib/api";
import { RESOURCE_CATEGORIES } from "../lib/categories";
import type { Resource, ResourceCategory } from "../lib/types";

export default function ResourcesPage() {
  const [items, setItems] = useState<Resource[]>([]);
  const [category, setCategory] = useState<ResourceCategory | "">("");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api.resources
      .list({ category: category || undefined, q: debouncedQ || undefined })
      .then((res) => !cancelled && setItems(res))
      .catch((e) => !cancelled && setError(messageOf(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [category, debouncedQ]);

  // Optimistic bookmark toggle with rollback on failure
  async function toggle(r: Resource) {
    const next = !r.bookmarked;
    const apply = (value: boolean) =>
      setItems((list) => list.map((x) => (x.id === r.id ? { ...x, bookmarked: value } : x)));
    apply(next);
    setError("");
    try {
      if (next) await api.bookmarks.add(r.id);
      else await api.bookmarks.remove(r.id);
    } catch (e) {
      apply(!next);
      setError(messageOf(e));
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Resources</h1>
        <p className="muted">Articles, videos, books and podcasts. Save the ones you want to come back to.</p>
      </div>

      <div className="toolbar">
        <div className="field grow">
          <label htmlFor="search">Search resources</label>
          <input id="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title or topic" />
        </div>
        <div className="chips" role="group" aria-label="Filter by type">
          <button className="chip" aria-pressed={category === ""} onClick={() => setCategory("")}>All</button>
          {RESOURCE_CATEGORIES.map((c) => (
            <button key={c.value} className="chip" aria-pressed={category === c.value} onClick={() => setCategory(c.value)}>
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="error-banner" role="alert">{error}</p>}

      {loading ? (
        <p className="muted" role="status">Loading resources…</p>
      ) : items.length === 0 && !error ? (
        <Empty title="No resources match" hint="Try a different search or choose another type." />
      ) : (
        <ul className="rows">
          {items.map((r) => (
            <ResourceRow key={r.id} resource={r} onToggle={(x) => void toggle(x)} />
          ))}
        </ul>
      )}
    </>
  );
}
