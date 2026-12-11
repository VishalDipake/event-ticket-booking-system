function PagePlaceholder({ title, description }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">EventHub</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{title}</h1><p className="mt-3 max-w-2xl leading-7 text-slate-600">{description}</p></section>;
}

export default PagePlaceholder;
