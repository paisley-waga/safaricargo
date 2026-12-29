export default function AdminLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="h-8 w-56 rounded-[var(--radius-input)] bg-[var(--color-surface)]" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-24 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)]" />
        <div className="h-24 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)]" />
        <div className="h-24 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)]" />
      </div>
      <div className="h-64 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)]" />
    </div>
  );
}
