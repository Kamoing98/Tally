import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Empty from "../components/Empty";
import ResourceRow from "../components/ResourceRow";
import { api, messageOf } from "../lib/api";
import type { Resource } from "../lib/types";

export default function ReadingList() {
  const [items, setItems] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.bookmarks.list();
      setItems(res.map((r) => ({ ...r, bookmarked: true })));
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  // Removes immediately; reloads the list if the request fails
  async function remove(r: Resource) {
    setItems((list) => list.filter((x) => x.id !== r.id));
    try {
      await api.bookmarks.remove(r.id);
    } catch (e) {
      setError(messageOf(e));
      await load();
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Reading list</h1>
        <p className="muted">Resources you've saved.</p>
      </div>

      {error && <p className="error-banner" role="alert">{error}</p>}

      {loading ? (
        <p className="muted" role="status">Loading your reading list…</p>
      ) : items.length === 0 && !error ? (
        <Empty title="Your reading list is empty" hint="Save a resource and it will appear here.">
          <Link to="/resources" className="btn">Browse resources</Link>
        </Empty>
      ) : (
        <ul className="rows">
          {items.map((r) => (
            <ResourceRow key={r.id} resource={r} removeLabel onToggle={(x) => void remove(x)} />
          ))}
        </ul>
      )}
    </>
  );
}
