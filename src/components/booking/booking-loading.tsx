import { BookingSteps } from "./booking-steps";

const placeholder = "rounded-lg bg-background-soft motion-safe:animate-pulse";

// Private booking steps can still stream their own contextual loading state.
export function BookingLoading({ step, title, message, showSteps = true, form = false }: {
  step: 2 | 3 | 4;
  title: string;
  message: string;
  showSteps?: boolean;
  form?: boolean;
}) {
  return <section className={`${showSteps ? "" : "mt-6 "}space-y-6`} aria-busy="true" aria-label={message}>
    {showSteps && <BookingSteps current={step} />}
    <h1 className="text-3xl font-semibold">{title}</h1>
    <p role="status" className="text-sm text-muted">{message}</p>
    <div aria-hidden="true" className={form ? "max-w-xl space-y-5" : "grid gap-6 md:grid-cols-2"}>
      {form ? [0, 1, 2, 3].map(i => <div key={i} className="space-y-2">
        <div className={`${placeholder} h-4 w-28`} />
        <div className="h-12 rounded-xl border border-line bg-surface" />
      </div>) : [0, 1].map(i => <div key={i} className="space-y-5 rounded-2xl border border-line bg-surface p-5">
        <div className={`${placeholder} h-6 w-40`} />
        <div className={`${placeholder} aspect-[3/2] w-full`} />
        <div className={`${placeholder} h-4 w-2/3`} />
      </div>)}
    </div>
  </section>;
}
