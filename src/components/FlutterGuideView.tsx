import { useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  RotateCcw,
} from 'lucide-react';
import {
  FLUTTER_CHECKLIST_SECTIONS,
  SPARK_PLAN_LIMITS,
  TROUBLESHOOTING_ITEMS,
} from '../data/flutterChecklist';

interface FlutterGuideViewProps {
  completedIds: string[];
  onToggleItem: (itemId: string) => void;
  onResetProgress: () => void;
  onNotify: (msg: string) => void;
}

export function FlutterGuideView({
  completedIds,
  onToggleItem,
  onResetProgress,
  onNotify,
}: FlutterGuideViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openTroubleshootingId, setOpenTroubleshootingId] = useState<string | null>(
    TROUBLESHOOTING_ITEMS[0]?.id ?? null,
  );
  const [expandedCodeIds, setExpandedCodeIds] = useState<Record<string, boolean>>({
    'proj-pubspec': true,
    'arch-repo': true,
  });

  const totalItems = FLUTTER_CHECKLIST_SECTIONS.reduce(
    (sum, section) => sum + section.items.length,
    0,
  );
  const completedCount = completedIds.length;
  const progressPercent = totalItems > 0 ? Math.round((completedCount / totalItems) * 100) : 0;

  async function handleCopy(text: string, key: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(`${label} copied`);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      onNotify('Clipboard access blocked — select and copy manually');
    }
  }

  function toggleCodeBlock(id: string) {
    setExpandedCodeIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section aria-label="Flutter and Firebase local setup checklist" className="max-w-4xl mx-auto space-y-10">
      {/* Header & Progress */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Flutter &amp; Firebase Local Checklist
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Follow these steps to run your native Flutter music player locally on the $0/month
              Firebase Spark plan with Clean Architecture and zero billing surprises.
            </p>
          </div>
          {completedCount > 0 && (
            <button
              type="button"
              onClick={onResetProgress}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <RotateCcw size={13} aria-hidden="true" />
              Reset progress
            </button>
          )}
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-slate-700 tabular-nums">
              {completedCount} of {totalItems} steps complete
            </span>
            <span className="font-mono text-teal-700 tabular-nums">{progressPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-teal-700 transition-[width] duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Spark Free Plan Summary Table */}
      <div className="space-y-3">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold text-slate-900">
            Why this setup stays free on the Spark plan
          </h2>
          <p className="text-sm text-slate-500">
            Keep user accounts and track metadata in Auth and Firestore, and serve audio from local
            assets or direct HTTPS URLs so you never hit a paid Storage requirement.
          </p>
        </div>

        <div className="overflow-x-auto border-t border-b border-slate-200">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">Service</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Plan</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Free Allowance</th>
                <th className="py-2.5 pl-4">Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {SPARK_PLAN_LIMITS.map((row) => {
                const isFree = row.tier.startsWith('Free');
                return (
                  <tr key={row.service}>
                    <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      {row.service}
                    </td>
                    <td
                      className={`py-3 px-4 font-medium whitespace-nowrap ${
                        isFree ? 'text-teal-700' : 'text-slate-500'
                      }`}
                    >
                      {row.tier}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      {row.allowance}
                    </td>
                    <td className="py-3 pl-4 text-slate-600">{row.notes}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ordered Checklist Sections */}
      <div className="space-y-10">
        {FLUTTER_CHECKLIST_SECTIONS.map((section) => (
          <div key={section.id} className="space-y-4">
            <div className="space-y-1 border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                {section.stepNumber}. {section.title}
              </h2>
              <p className="text-sm text-slate-500">{section.description}</p>
            </div>

            <div className="space-y-4">
              {section.items.map((item) => {
                const checked = completedIds.includes(item.id);
                const cmdKey = `cmd-${item.id}`;
                const codeKey = `code-${item.id}`;
                const codeOpen = Boolean(expandedCodeIds[item.id]);

                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-xl border transition-colors ${
                      checked
                        ? 'bg-teal-50/40 border-teal-200/80'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        aria-label={`Mark "${item.title}" complete`}
                        onClick={() => onToggleItem(item.id)}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                          checked
                            ? 'bg-teal-700 border-teal-700 text-white'
                            : 'bg-white border-slate-300 hover:border-teal-600'
                        }`}
                      >
                        {checked && <Check size={13} strokeWidth={2.5} />}
                      </button>

                      <div className="min-w-0 flex-1 space-y-2.5">
                        <button
                          type="button"
                          onClick={() => onToggleItem(item.id)}
                          className="text-left cursor-pointer block w-full"
                        >
                          <p
                            className={`text-sm font-semibold ${
                              checked ? 'text-slate-500 line-through' : 'text-slate-900'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                            {item.summary}
                          </p>
                        </button>

                        {item.command && (
                          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 text-slate-100">
                            <code className="font-mono text-xs overflow-x-auto whitespace-nowrap">
                              {item.command}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopy(item.command!, cmdKey, 'Command')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-slate-200 hover:text-white hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                            >
                              {copiedKey === cmdKey ? (
                                <>
                                  <Check size={12} />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy size={12} />
                                  Copy
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        {item.codeBlock && (
                          <div className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                            <div className="flex items-center justify-between px-3 py-2 bg-slate-100/80 border-b border-slate-200">
                              <button
                                type="button"
                                onClick={() => toggleCodeBlock(item.id)}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-950 cursor-pointer"
                              >
                                <ChevronDown
                                  size={14}
                                  className={`transition-transform duration-150 ${
                                    codeOpen ? 'rotate-0' : '-rotate-90'
                                  }`}
                                />
                                <span className="font-mono">{item.codeBlock.label}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(item.codeBlock!.code, codeKey, 'Code snippet')
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-200/70 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                              >
                                {copiedKey === codeKey ? (
                                  <>
                                    <Check size={12} />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy size={12} />
                                    Copy snippet
                                  </>
                                )}
                              </button>
                            </div>
                            {codeOpen && (
                              <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed text-slate-800 bg-white">
                                <code>{item.codeBlock.code}</code>
                              </pre>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Troubleshooting Accordions */}
      <div className="space-y-4 pt-2">
        <div className="space-y-1 border-b border-slate-200 pb-3">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            06. Common local issues &amp; quick fixes
          </h2>
          <p className="text-sm text-slate-500">
            If something blocks your first local run, check the matching fix below.
          </p>
        </div>

        <div className="divide-y divide-slate-200 border-b border-slate-200">
          {TROUBLESHOOTING_ITEMS.map((issue) => {
            const isOpen = openTroubleshootingId === issue.id;
            const copyKey = `fix-${issue.id}`;

            return (
              <div key={issue.id} className="py-3">
                <button
                  type="button"
                  onClick={() => setOpenTroubleshootingId(isOpen ? null : issue.id)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left py-1 cursor-pointer"
                >
                  <span className="text-sm font-semibold text-slate-900">{issue.symptom}</span>
                  <ChevronDown
                    size={16}
                    className={`text-slate-400 shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : 'rotate-0'
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="pt-2.5 pb-1 space-y-2.5 text-sm">
                    <p className="text-slate-500">
                      <span className="font-medium text-slate-700">Why it happens: </span>
                      {issue.cause}
                    </p>
                    <p className="text-slate-700">
                      <span className="font-medium text-slate-900">Fix: </span>
                      {issue.fix}
                    </p>
                    {issue.command && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 text-slate-100">
                        <code className="font-mono text-xs overflow-x-auto whitespace-nowrap">
                          {issue.command}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy(issue.command!, copyKey, 'Command')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-slate-200 hover:bg-slate-700 shrink-0 cursor-pointer"
                        >
                          {copiedKey === copyKey ? <Check size={12} /> : <Copy size={12} />}
                          {copiedKey === copyKey ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
