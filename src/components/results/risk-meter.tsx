"use client";

import type { DimensionScore, ScoreSummary } from "@/lib/types";
import type { RiskDimension } from "@/lib/constants";
import {
  GRADE_BAR_CLASS,
  GRADE_BADGE_CLASS,
  GRADE_LABEL,
  GRADE_ORDER,
  GRADE_SCORE_RANGE_LABEL,
} from "@/lib/risk-score";

type Props = {
  dimensions: DimensionScore[];
  summary: ScoreSummary;
};

const gradeBarColor = GRADE_BAR_CLASS;

const gradeBg = GRADE_BADGE_CLASS;

const CATEGORIES: { label: string; dimensions: RiskDimension[] }[] = [
  {
    label: "輸出規制リスク",
    dimensions: ["sanctions", "catchAll", "useCase"],
  },
  {
    label: "企業信用リスク",
    dimensions: ["endUser", "ubo", "peps", "reputation"],
  },
  {
    label: "国リスク",
    dimensions: ["country"],
  },
];

export function RiskMeter({ dimensions }: Props) {
  const dimMap = new Map(dimensions.map((d) => [d.dimension, d]));

  return (
    <div className="bg-panel border border-slate-200 rounded-2xl shadow-sm p-6">
      <h3 className="text-base font-bold text-slate-900 mb-4">リスクメーター</h3>

      <div className="space-y-6">
        {CATEGORIES.map((cat) => {
          const catDims = cat.dimensions
            .map((k) => dimMap.get(k))
            .filter((d): d is DimensionScore => d !== undefined);

          if (catDims.length === 0) return null;

          const avgScore =
            catDims.reduce((s, d) => s + d.score, 0) / catDims.length;
          const maxGrade = catDims.reduce(
            (worst, d) => {
              return GRADE_ORDER[d.grade] > GRADE_ORDER[worst] ? d.grade : worst;
            },
            "A" as "A" | "B" | "C",
          );

          return (
            <div key={cat.label}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-700">
                  {cat.label}
                </span>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${gradeBg[maxGrade]}`}
                >
                  {maxGrade}
                </span>
              </div>

              {/* 個別次元バー */}
              <div className="space-y-1.5">
                {catDims.map((d) => (
                  <div key={d.dimension}>
                    <div className="flex justify-between text-xs text-slate-500 mb-0.5">
                      <span>{d.label}</span>
                      <span>{d.score}点</span>
                    </div>
                    <div aria-hidden="true" className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${gradeBarColor[d.grade]}`}
                        style={{ width: `${d.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* カテゴリ平均 */}
              <p className="text-xs text-slate-500 mt-1.5">
                カテゴリ平均スコア: {Math.round(avgScore)}点
              </p>
            </div>
          );
        })}
      </div>

      {/* スコア凡例 */}
      <div className="mt-4 pt-4 border-t border-slate-100 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" />
          A（{GRADE_SCORE_RANGE_LABEL.A}: {GRADE_LABEL.A}）
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
          B（{GRADE_SCORE_RANGE_LABEL.B}: {GRADE_LABEL.B}）
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full bg-rose-400 inline-block" />
          C（{GRADE_SCORE_RANGE_LABEL.C}: {GRADE_LABEL.C}）
        </span>
      </div>
    </div>
  );
}
