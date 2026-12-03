import type { EvidenceItem, AiModel } from "@/lib/types";

const confidenceColor = (confidence: number) => {
  if (confidence >= 0.8) return "text-emerald-400 bg-tint-emerald border-tint-emerald-border";
  if (confidence >= 0.5) return "text-amber-400 bg-tint-amber border-tint-amber-border";
  return "text-rose-400 bg-tint-rose border-tint-rose-border";
};

const modelBadge: Record<AiModel, { label: string; cls: string }> = {
  "gpt-4o": { label: "GPT-4o", cls: "bg-tint-emerald text-emerald-400 border-tint-emerald-border" },
  "claude": { label: "Claude", cls: "bg-tint-amber text-amber-400 border-tint-amber-border" },
  "gemini": { label: "Gemini", cls: "bg-tint-sky text-sky-400 border-sky-400/40" },
  "mock": { label: "モック", cls: "bg-slate-50 text-slate-500 border-slate-200" },
};

export function SourceEvidenceList({ items }: { items: EvidenceItem[] }) {
  return (
    <div className="grid gap-3">
      {items.map((item) => (
        <article
          key={item.id}
          className="rounded-[1.25rem] border border-slate-200 bg-panel/95 p-5 shadow-[0_12px_30px_rgba(15,23,42,0.06)] transition hover:border-slate-300 hover:shadow-[0_16px_40px_rgba(15,23,42,0.1)]"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
            <div className="flex flex-wrap items-center gap-2">
              {item.aiModel && modelBadge[item.aiModel] && (
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${modelBadge[item.aiModel].cls}`}>
                  {modelBadge[item.aiModel].label}
                </span>
              )}
              <span className="rounded-full bg-tint-blue px-2.5 py-0.5 text-xs text-brand-navy">
                {item.sourceName}
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${confidenceColor(item.confidence)}`}>
                信頼度 {Math.round(item.confidence * 100)}%
              </span>
            </div>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-600">{item.summary}</p>
          {item.verification === "official" && item.url ? (
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-navy hover:underline"
            >
              参照元を開く（公式情報）
              <svg viewBox="0 0 16 16" fill="currentColor" className="h-3 w-3">
                <path fillRule="evenodd" d="M6.22 8.72a.75.75 0 0 0 1.06 1.06l5.22-5.22v1.69a.75.75 0 0 0 1.5 0v-3.5a.75.75 0 0 0-.75-.75h-3.5a.75.75 0 0 0 0 1.5h1.69L6.22 8.72ZM3.5 6.75c-.69 0-1.25.56-1.25 1.25v4.5c0 .69.56 1.25 1.25 1.25h4.5c.69 0 1.25-.56 1.25-1.25v-1.5a.75.75 0 0 0-1.5 0v1.5h-4.5V8h1.5a.75.75 0 0 0 0-1.5h-1.5Z" clipRule="evenodd" />
              </svg>
            </a>
          ) : (
            <p className="mt-3 text-xs leading-5 text-amber-600">
              {item.verificationReason ??
                "根拠URLはAI生成の未検証情報のため、確定情報としては表示していません。"}
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
