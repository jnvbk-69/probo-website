interface HowItWorksViewProps {
  onStartTrading: () => void;
}

export function HowItWorksView({ onStartTrading }: HowItWorksViewProps) {
  const steps = [
    {
      index: '01.',
      title: 'Pick a real-world event',
      body: 'Browse live binary questions across Cricket, Crypto, Finance, Tech, and Entertainment. Each contract resolves cleanly to Yes or No based on a verified public source.',
    },
    {
      index: '02.',
      title: 'Trade between ₹0.5 and ₹9.5',
      body: 'Prices reflect the market’s implied probability (e.g., ₹6.5 means a 65% chance). Buy instantly at the best ask, or switch to Set Price to place a resting limit order.',
    },
    {
      index: '03.',
      title: 'Exit early or settle at ₹10',
      body: 'If your view plays out, exit your shares anytime in Portfolio to lock in gains at the live bid, or hold until settlement where every winning share pays ₹10.00.',
    },
  ];

  return (
    <section aria-label="How Probo Works" className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight text-balance">
          Turn your conviction on live events into tradable contracts
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
          Probo operates an open order-book exchange for binary outcomes. Every Yes contract at ₹P is matched with a No contract at ₹(10 − P), ensuring transparent pricing without house odds.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onStartTrading}
            className="min-h-[44px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            Browse Live Markets
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {steps.map((step) => (
          <div
            key={step.index}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5"
          >
            <p className="font-mono text-xs font-semibold text-sky-700">{step.index}</p>
            <h2 className="font-display text-base font-bold text-slate-950">{step.title}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{step.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
