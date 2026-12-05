export const formatKg = (n: number) =>
  `${n.toLocaleString(undefined, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} kg`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });

export const formatWeek = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });

export const todayISO = () => new Date().toISOString().slice(0, 10);
