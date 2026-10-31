import { Link } from 'react-router-dom'

function StripeCancelPage() {
  return (
    <main className="payment-shell flex min-h-screen items-center justify-center px-5 py-12 text-white">
      <section className="w-full max-w-lg rounded-2xl border border-[#45436a] bg-[#22213f] p-8 text-center shadow-[0_20px_50px_#09091440] sm:p-10">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-400/15 text-rose-300" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" className="h-8 w-8" stroke="currentColor" strokeWidth="2">
            <path d="m7 7 10 10M17 7 7 17" strokeLinecap="round" />
          </svg>
        </span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[#aaa8d0]">Payment update</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold">Checkout cancelled</h1>
        <p className="mt-4 text-sm leading-6 text-[#c5c3df]">
          Your payment wasn’t completed, and you haven’t been charged. You can return to the packages and try again whenever you’re ready.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Link
            to="/payment"
            className="flex items-center justify-center rounded-lg bg-[#7774bd] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#8986d0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Return to packages
          </Link>
          <Link
            to="/dashboard"
            className="flex items-center justify-center rounded-lg border border-white/15 px-5 py-3 text-sm font-semibold text-[#c5c3df] transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Back to dashboard
          </Link>
        </div>
      </section>
    </main>
  )
}

export default StripeCancelPage
