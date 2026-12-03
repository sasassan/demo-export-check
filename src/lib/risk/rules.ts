/**
 * 後方互換用の再エクスポート。
 * リスクスコアの正となる定義は @/lib/risk-score に集約されている。
 * 新規コードは @/lib/risk-score を直接参照すること。
 */
export { scoreToGrade, maxGrade } from "@/lib/risk-score";
export type { Grade } from "@/lib/types";
