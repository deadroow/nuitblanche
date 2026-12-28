export default function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-xl backdrop-blur ${className}`}
    >
      {children}
    </div>
  );
}