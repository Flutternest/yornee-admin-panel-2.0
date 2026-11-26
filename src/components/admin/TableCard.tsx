export function TableCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card shadow-panel dark:shadow-none overflow-hidden">
      {children}
    </div>
  );
}
