function LoadingSpinner({ label = 'Loading' }) {
  return <div aria-live="polite" className="flex items-center gap-3 text-sm text-slate-600"><span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" /><span>{label}</span></div>;
}

export default LoadingSpinner;
