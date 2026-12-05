import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Empty from "../components/Empty";
import { api, messageOf } from "../lib/api";
import { ACTION_CATEGORIES, categoryMeta } from "../lib/categories";
import { formatKg, formatWeek } from "../lib/format";
import type { ActionCategory, Scope, Summary } from "../lib/types";

const WEEKS = 8;
const kgTip = (v: unknown) => `${Number(v).toFixed(1)} kg`;

export default function Dashboard() {
  const [scope, setScope] = useState<Scope>("community");
  const [data, setData] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hidden, setHidden] = useState<Set<ActionCategory>>(new Set());

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api.stats
      .summary(scope, WEEKS)
      .then((res) => !cancelled && setData(res))
      .catch((e) => !cancelled && setError(messageOf(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [scope]);

  function toggleCategory(c: ActionCategory) {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(c)) next.delete(c);
      else next.add(c);
      return next;
    });
  }

  const visible = useMemo(() => ACTION_CATEGORIES.filter((c) => !hidden.has(c.value)), [hidden]);

  const categoryRows = useMemo(
    () =>
      (data?.byCategory ?? [])
        .filter((c) => !hidden.has(c.category))
        .map((c) => ({ ...categoryMeta(c.category), total: c.total }))
        .sort((a, b) => b.total - a.total),
    [data, hidden]
  );

  const headline = data
    ? scope === "community"
      ? `The community has saved ${formatKg(data.totalImpact)} of CO₂e in the last ${WEEKS} weeks.`
      : `You've saved ${formatKg(data.totalImpact)} of CO₂e in the last ${WEEKS} weeks.`
    : "Dashboard";

  const empty = !!data && data.actionCount === 0;

  return (
    <>
      <section className="hero" aria-labelledby="headline">
        <div className="segmented" role="group" aria-label="Show data for">
          <button aria-pressed={scope === "community"} onClick={() => setScope("community")}>Community</button>
          <button aria-pressed={scope === "me"} onClick={() => setScope("me")}>Just me</button>
        </div>

        <h1 id="headline">{loading && !data ? "Loading the numbers…" : headline}</h1>
        {data && !empty && (
          <p className="muted">
            {data.actionCount.toLocaleString()} actions
            {scope === "community" && ` from ${data.activeUsers.toLocaleString()} people`}.
          </p>
        )}

        {error && (
          <p className="error-banner" role="alert">{error}</p>
        )}

        {loading && !data ? (
          <div className="skeleton" aria-hidden="true" />
        ) : empty ? (
          <Empty
            title={scope === "me" ? "You haven't logged any actions in this period" : "No actions logged in this period"}
            hint="Log an action and it will appear in these charts."
          >
            <Link to="/actions" className="btn">Log an action</Link>
          </Empty>
        ) : (
          data && (
            <>
              <div className="legend" role="group" aria-label="Show or hide categories">
                {ACTION_CATEGORIES.map((c) => (
                  <button key={c.value} aria-pressed={!hidden.has(c.value)} onClick={() => toggleCategory(c.value)}>
                    <span className="dot" style={{ background: c.color }} aria-hidden="true" />
                    {c.label}
                  </button>
                ))}
              </div>
              <div
                className="chart-wrap"
                role="img"
                aria-label={`Stacked bar chart of weekly CO2e saved by category over the last ${WEEKS} weeks`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.byWeek} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="#cbd5da" />
                    <XAxis dataKey="weekStart" tickFormatter={formatWeek} tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} width={64} unit=" kg" />
                    <Tooltip
                      formatter={(v, name) => [kgTip(v), name]}
                      labelFormatter={(l) => `Week of ${formatWeek(String(l))}`}
                      cursor={{ fill: "rgba(21,38,47,0.06)" }}
                    />
                    {visible.map((c) => (
                      <Bar key={c.value} dataKey={c.value} name={c.label} stackId="week" fill={c.color} isAnimationActive={false} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )
        )}
      </section>

      {data && !empty && (
        <div className="split">
          <section aria-labelledby="by-cat">
            <h2 id="by-cat">By category</h2>
            <div
              style={{ height: Math.max(160, categoryRows.length * 48) }}
              role="img"
              aria-label={`Total CO2e saved by category: ${categoryRows.map((c) => `${c.label} ${c.total.toFixed(1)} kg`).join(", ")}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryRows} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="label" width={80} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v) => kgTip(v)} cursor={{ fill: "rgba(21,38,47,0.06)" }} />
                  <Bar dataKey="total" name="CO₂e saved" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                    {categoryRows.map((c) => (
                      <Cell key={c.value} fill={c.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section aria-labelledby="top">
            <h2 id="top">Most common actions</h2>
            {data.topActions.length === 0 ? (
              <p className="muted">Nothing to rank yet.</p>
            ) : (
              <ol className="rank">
                {data.topActions.map((a, i) => (
                  <li key={a.title}>
                    <span className="n">{i + 1}</span>
                    <span className="t">{a.title}</span>
                    <span className="v">{a.count}×</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}
    </>
  );
}
