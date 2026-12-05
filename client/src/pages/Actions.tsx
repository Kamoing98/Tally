import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import ConfirmDialog from "../components/ConfirmDialog";
import CategoryDot from "../components/CategoryDot";
import Empty from "../components/Empty";
import { ApiError, api, messageOf } from "../lib/api";
import { ACTION_CATEGORIES } from "../lib/categories";
import { formatDate, formatKg, todayISO } from "../lib/format";
import type { Action, ActionCategory } from "../lib/types";

const PAGE_SIZE = 10;

interface Draft {
  title: string;
  category: ActionCategory;
  impactScore: string;
  date: string;
}
const emptyDraft = (): Draft => ({ title: "", category: "TRANSPORT", impactScore: "", date: todayISO() });

export default function ActionsPage() {
  const [items, setItems] = useState<Action[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<ActionCategory | "">("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");

  const [toDelete, setToDelete] = useState<Action | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.actions.list({ page, pageSize: PAGE_SIZE, category: filter || undefined });
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setLoadError(messageOf(e));
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => {
    void load();
  }, [load]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function startEdit(a: Action) {
    setEditingId(a.id);
    setDraft({ title: a.title, category: a.category, impactScore: String(a.impactScore), date: a.date.slice(0, 10) });
    setErrors({});
    setFormError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(emptyDraft());
    setErrors({});
    setFormError("");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setNotice("");

    const next: Record<string, string> = {};
    const title = draft.title.trim();
    const score = Number(draft.impactScore);
    if (!title) next.title = "Describe what you did.";
    else if (title.length > 120) next.title = "Keep it under 120 characters.";
    if (draft.impactScore === "" || Number.isNaN(score) || score < 0) next.impactScore = "Enter a number of 0 or more.";
    if (!draft.date) next.date = "Choose a date.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    const payload = { title, category: draft.category, impactScore: score, date: draft.date };
    try {
      if (editingId) {
        await api.actions.update(editingId, payload);
        setNotice("Action updated.");
        cancelEdit();
        await load();
      } else {
        await api.actions.create(payload);
        setNotice("Action logged.");
        setDraft(emptyDraft());
        if (page !== 1) setPage(1);
        else await load();
      }
    } catch (err) {
      if (err instanceof ApiError && err.fields) setErrors(err.fields);
      else setFormError(messageOf(err));
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.actions.remove(toDelete.id);
      setNotice("Action deleted.");
      if (editingId === toDelete.id) cancelEdit();
      setToDelete(null);
      if (items.length === 1 && page > 1) setPage((p) => p - 1);
      else await load();
    } catch (err) {
      setToDelete(null);
      setLoadError(messageOf(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>My actions</h1>
        <p className="muted">Log what you did and how much CO₂e it saved.</p>
      </div>

      <form className="panel stack" onSubmit={onSubmit} noValidate aria-labelledby="form-title">
        <h2 id="form-title">{editingId ? "Edit action" : "Log an action"}</h2>
        {formError && <p className="error-banner" role="alert">{formError}</p>}
        <div className="form-grid">
          <div className="field wide">
            <label htmlFor="title">What did you do?</label>
            <input id="title" value={draft.title} maxLength={140} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-invalid={!!errors.title} aria-describedby={errors.title ? "title-err" : undefined} />
            {errors.title && <p id="title-err" className="error">{errors.title}</p>}
          </div>
          <div className="field">
            <label htmlFor="category">Category</label>
            <select id="category" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as ActionCategory })}>
              {ACTION_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="impact">CO₂e saved (kg)</label>
            <input id="impact" type="number" inputMode="decimal" min="0" step="0.1" value={draft.impactScore} onChange={(e) => setDraft({ ...draft, impactScore: e.target.value })} aria-invalid={!!errors.impactScore} aria-describedby={errors.impactScore ? "impact-err" : "impact-hint"} />
            {errors.impactScore ? <p id="impact-err" className="error">{errors.impactScore}</p> : <p id="impact-hint" className="hint">Your best estimate is fine.</p>}
          </div>
          <div className="field">
            <label htmlFor="date">Date</label>
            <input id="date" type="date" max={todayISO()} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} aria-invalid={!!errors.date} />
            {errors.date && <p className="error">{errors.date}</p>}
          </div>
        </div>
        <div className="form-actions">
          <button className="btn" type="submit" disabled={saving}>
            {saving ? "Saving…" : editingId ? "Save changes" : "Log action"}
          </button>
          {editingId && <button type="button" className="btn btn-quiet" onClick={cancelEdit}>Cancel</button>}
        </div>
      </form>

      <section aria-labelledby="list-title" className="page" style={{ padding: 0 }}>
        <div className="toolbar">
          <h2 id="list-title" className="grow">Your log</h2>
          <div className="field">
            <label htmlFor="filter">Filter by category</label>
            <select id="filter" value={filter} onChange={(e) => { setFilter(e.target.value as ActionCategory | ""); setPage(1); }}>
              <option value="">All categories</option>
              {ACTION_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div role="status">{notice && <p className="notice">{notice}</p>}</div>
        {loadError && <p className="error-banner" role="alert">{loadError} <button className="btn btn-quiet" onClick={() => void load()}>Retry</button></p>}

        {loading ? (
          <p className="muted" role="status">Loading your actions…</p>
        ) : items.length === 0 && !loadError ? (
          <Empty
            title={filter ? "No actions in this category yet" : "You haven't logged any actions yet"}
            hint={filter ? "Try another category or log a new action above." : "Log your first action above and it will show up on the dashboard."}
          />
        ) : (
          <ul className="rows">
            {items.map((a) => (
              <li key={a.id} className="row">
                <div className="grow">
                  <p className="row-title" style={{ textDecoration: "none" }}>{a.title}</p>
                  <p className="meta"><CategoryDot category={a.category} /> · {formatDate(a.date)}</p>
                </div>
                <span className="amount">{formatKg(a.impactScore)}</span>
                <div className="row-actions">
                  <button className="btn btn-quiet" onClick={() => startEdit(a)} aria-label={`Edit ${a.title}`}>Edit</button>
                  <button className="btn btn-quiet" onClick={() => setToDelete(a)} aria-label={`Delete ${a.title}`}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {total > PAGE_SIZE && (
          <div className="pager">
            <button className="btn btn-quiet" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted">Page {page} of {pages}</span>
            <button className="btn btn-quiet" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </section>

      {toDelete && (
        <ConfirmDialog
          title="Delete this action?"
          body={`"${toDelete.title}" will be removed from your log and the dashboard totals.`}
          confirmLabel="Delete action"
          busy={deleting}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
