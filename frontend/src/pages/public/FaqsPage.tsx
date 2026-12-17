import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { DisabledSectionNotice, usePublicSite } from './PublicLayout';

export function FaqsPage() {
  const { bootstrap, isSectionEnabled, secContent } = usePublicSite();
  const [openFaqId, setOpenFaqId] = useState<number | null>(null);

  const faqsEnabled = isSectionEnabled('faqs');
  const rulesEnabled = isSectionEnabled('rules');

  if (!faqsEnabled && !rulesEnabled) {
    return <DisabledSectionNotice title="FAQS & RULES" />;
  }

  const { faqs } = bootstrap;
  const faqsContent = secContent('faqs');
  const rulesSec = secContent('rules');

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:py-16 space-y-12">
      {/* FAQS */}
      {faqsEnabled && (
        <section className="mx-auto max-w-4xl">
          <div className="text-center mb-8">
            <div className="text-xs font-bold uppercase tracking-[0.25em] text-gold-400">
              Knowledge Base
            </div>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
              {faqsContent.heading || 'FAQS'}
            </h1>
          </div>

          <div className="space-y-3">
            {faqs.map((faq) => {
              const open = openFaqId === faq.id;
              return (
                <div key={faq.id} className="glass-panel rounded-2xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaqId(open ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                  >
                    <span className="flex items-center gap-2.5 text-sm font-semibold text-white">
                      <HelpCircle className="h-4 w-4 shrink-0 text-doom-400" />
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-gold-400 transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="border-t border-zinc-800/80 px-6 py-4 text-sm text-zinc-300">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* RULES & GUIDELINES */}
      {rulesEnabled && (
        <section id="rules">
          <div className="glass-panel rounded-3xl p-8">
            <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
              Doomsday Directive &amp; Code of Conduct
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              {rulesSec.heading || 'RULES & GUIDELINES'}
            </h2>
            <ul className="mt-5 space-y-3 text-sm text-zinc-300">
              {(rulesSec.rules || []).map((rule: string, idx: number) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-doom-500/40 bg-doom-500/15 font-display text-xs font-bold text-doom-300">
                    {idx + 1}
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
