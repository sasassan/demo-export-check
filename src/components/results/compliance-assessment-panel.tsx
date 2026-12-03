import type {
  ComplianceAssessment,
  DeterminationSource,
  JudgementState,
} from "@/lib/compliance/types";
import {
  DETERMINATION_SOURCE_LABEL,
  JUDGEMENT_STATE_LABEL,
} from "@/lib/compliance/types";

const stateBadge: Record<JudgementState, string> = {
  applicable: "border-tint-rose-border bg-tint-rose text-rose-400",
  expert_review: "border-tint-rose-border bg-tint-rose text-rose-400",
  confirmation_required: "border-tint-amber-border bg-tint-amber text-amber-400",
  pending: "border-tint-amber-border bg-tint-amber text-amber-400",
  unconfirmed: "border-slate-200 bg-slate-50 text-slate-500",
  non_applicable_candidate: "border-tint-emerald-border bg-tint-emerald text-emerald-400",
  not_applicable: "border-tint-emerald-border bg-tint-emerald text-emerald-400",
};

const sourceBadge: Record<DeterminationSource, string> = {
  mechanical: "border-slate-200 bg-slate-100 text-slate-600",
  ai_estimation: "border-violet-400/40 bg-tint-violet text-violet-400",
};

/**
 * 法令・規制判定と一般取引リスク評価を分離して表示するパネル（Phase 2）。
 *
 * - 法令上の懸念は総合スコアに関わらず独立した警告として表示する。
 * - 該非判定は「機械的照合」と「AI推定」を区別し、公式情報と基準日を併記する。
 * - 不足情報は低リスクとして処理せず、必要な追加情報を具体的に提示する。
 */
export function ComplianceAssessmentPanel({
  assessment,
}: {
  assessment: ComplianceAssessment;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-panel p-6 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tint-blue">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5 text-brand-navy">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
          </svg>
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-900">法令・規制判定（独立評価）</h2>
          <p className="text-sm text-slate-500">
            法令上の懸念事項は一般リスクの平均点では相殺せず、独立して確認します。
          </p>
        </div>
      </div>

      {/* 独立警告 */}
      {assessment.independentWarnings.length > 0 && (
        <div className="mb-5 rounded-xl border border-tint-rose-border bg-tint-rose px-4 py-3">
          <p className="mb-2 text-xs font-semibold text-rose-400">
            総合スコアに関わらず確認が必要な法令上の警告
          </p>
          <ul className="space-y-1">
            {assessment.independentWarnings.map((warning) => (
              <li key={warning} className="flex items-start gap-2 text-sm leading-6 text-rose-400">
                <span className="mt-0.5 shrink-0">・</span>
                <span>{warning}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 判定品質低下の表示 */}
      {assessment.degraded && (
        <div className="mb-5 rounded-xl border border-tint-amber-border bg-tint-amber px-4 py-3">
          <p className="text-xs font-semibold text-amber-300">判定品質の注意</p>
          <p className="mt-1 text-sm leading-6 text-amber-400">
            {assessment.degradedReason ?? "AI/外部APIの判定がフォールバック状態です。低リスク判定や正常終了とはみなさないでください。"}
          </p>
        </div>
      )}

      {/* 法令・規制判定一覧 */}
      <div className="mb-6">
        <h3 className="mb-2 text-sm font-semibold text-slate-900">法令・規制判定</h3>
        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
          {assessment.legalDeterminations.map((item) => (
            <div key={item.key} className="grid gap-2 px-4 py-3 md:grid-cols-[220px_1fr]">
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-slate-900">{item.label}</span>
                <div className="flex flex-wrap gap-1.5">
                  <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${stateBadge[item.state]}`}>
                    {JUDGEMENT_STATE_LABEL[item.state]}
                  </span>
                  <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${sourceBadge[item.source]}`}>
                    {DETERMINATION_SOURCE_LABEL[item.source]}
                  </span>
                </div>
              </div>
              <div className="text-sm leading-6 text-slate-700">
                <p>{item.basis}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  {item.officialRef ? (
                    <a
                      href={item.officialRef.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-brand-navy underline decoration-brand-navy/30 underline-offset-2 hover:decoration-brand-navy"
                    >
                      {item.officialRef.label}
                    </a>
                  ) : null}
                  <span>基準日: {item.referenceDate}</span>
                  <span>
                    確認日時:{" "}
                    {new Date(item.confirmedAt).toLocaleString("ja-JP")}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 該非判定支援 */}
      {assessment.classification.length > 0 && (
        <div className="mb-6">
          <h3 className="mb-2 text-sm font-semibold text-slate-900">
            リスト規制・該非判定支援（機械的照合）
          </h3>
          <div className="space-y-2">
            {assessment.classification.map((candidate) => (
              <div
                key={`${candidate.itemNumber}-${candidate.categoryLabel}`}
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-slate-300 bg-panel px-2 py-0.5 text-sm font-bold text-slate-900">
                    {candidate.itemNumber}
                  </span>
                  <span className="text-sm font-semibold text-slate-900">
                    {candidate.categoryLabel}
                  </span>
                  <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${stateBadge[candidate.state]}`}>
                    {JUDGEMENT_STATE_LABEL[candidate.state]}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">{candidate.lawName}</p>
                <p className="mt-1 text-sm leading-6 text-slate-700">{candidate.condition}</p>
                {candidate.matchedKeywords.length > 0 && (
                  <p className="mt-1.5 text-xs text-slate-500">
                    検出キーワード: {candidate.matchedKeywords.join("、")}
                  </p>
                )}
                {candidate.missingSpecs.length > 0 && (
                  <p className="mt-1.5 text-xs font-medium text-amber-600">
                    不足している仕様: {candidate.missingSpecs.join("、")}
                  </p>
                )}
                {candidate.providedSpecs.length > 0 && (
                  <p className="mt-1 text-xs text-slate-500">
                    入力済み仕様: {candidate.providedSpecs.join("、")}
                  </p>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <a
                    href={candidate.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-brand-navy underline decoration-brand-navy/30 underline-offset-2 hover:decoration-brand-navy"
                  >
                    経済産業省 該非判定／マトリクス表
                  </a>
                  <span>基準日: {candidate.referenceDate}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* キャッチオール規制 */}
      {assessment.catchAll && (
        <div className="mb-6">
          <h3 className="mb-2 text-sm font-semibold text-slate-900">
            キャッチオール規制・許可制度
          </h3>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="grid gap-2 text-sm md:grid-cols-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">客観要件</span>
                <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${stateBadge[assessment.catchAll.objectiveRequirement]}`}>
                  {JUDGEMENT_STATE_LABEL[assessment.catchAll.objectiveRequirement]}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">インフォーム要件</span>
                <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${stateBadge[assessment.catchAll.informRequirement]}`}>
                  {JUDGEMENT_STATE_LABEL[assessment.catchAll.informRequirement]}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">外国ユーザーリスト</span>
                <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${stateBadge[assessment.catchAll.foreignUserList]}`}>
                  {JUDGEMENT_STATE_LABEL[assessment.catchAll.foreignUserList]}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">包括許可の利用可否</span>
                <span className="text-xs font-semibold text-slate-600">
                  {assessment.catchAll.bulkLicenseAssertable ? "利用可能（保有確認済み）" : "保有状況未確認（断定しない）"}
                </span>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {assessment.catchAll.wmdFlag && (
                <span className="rounded-full border border-tint-rose-border bg-tint-rose px-2 py-0.5 text-[11px] font-bold text-rose-400">
                  大量破壊兵器関連の懸念あり
                </span>
              )}
              {assessment.catchAll.conventionalWeaponsFlag && (
                <span className="rounded-full border border-tint-rose-border bg-tint-rose px-2 py-0.5 text-[11px] font-bold text-rose-400">
                  通常兵器関連の懸念あり
                </span>
              )}
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-700">{assessment.catchAll.rationale}</p>
            <p className="mt-1 text-sm leading-6 text-slate-700">
              許可の案内: {assessment.catchAll.licenseGuidance}
            </p>
          </div>
        </div>
      )}

      {/* 不足情報 */}
      {assessment.missingInfo.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-900">不足情報（追加確認が必要）</h3>
          <p className="mb-2 text-xs leading-5 text-slate-500">
            不足情報を低リスクとして扱わず、必要な追加情報を具体的に確認してください。
          </p>
          <ul className="space-y-2">
            {assessment.missingInfo.map((info) => (
              <li
                key={info.key}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <span className="mt-0.5 shrink-0 rounded-md border border-slate-300 bg-panel px-2 py-0.5 text-xs font-semibold text-slate-700">
                  {info.label}
                </span>
                <span className="text-sm leading-6 text-slate-700">{info.prompt}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
