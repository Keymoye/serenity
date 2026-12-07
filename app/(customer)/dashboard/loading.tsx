export default function DashboardLoading() {
  return (
    <div className="max-w-content mx-auto px-4 py-8 space-y-4">
      <div className="h-7 w-48 rounded-xl bg-slate-100 animate-pulse" />
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-4 w-64 rounded-xl bg-slate-100 animate-pulse" />
        ))}
      </div>
    </div>
  );
}