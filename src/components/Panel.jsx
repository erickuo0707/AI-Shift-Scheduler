import { cn } from "./ui/cn";

export function Panel({ title, sub, actions, children, className, id }) {
  return (
    <section id={id} className={cn("print-plain mb-8 scroll-mt-24 rounded-[20px] border border-line bg-white p-6 sm:p-8", className)}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="m-0 font-hand text-[1.65rem] font-bold leading-tight text-ink">{title}</h2>
          {sub && <p className="mt-1.5 mb-0 max-w-[680px] text-[0.92rem] text-dim">{sub}</p>}
        </div>
        {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}
