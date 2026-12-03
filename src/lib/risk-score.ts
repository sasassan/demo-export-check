import type { Grade } from "@/lib/types";

/**
 * リスクスコアの唯一の正となる定義（Single Source of Truth）。
 *
 * このモジュール以外で A/B/C の閾値・日本語名称・色・説明文・点数範囲を
 * ハードコードしてはならない。ページ・デモ・PDF・CSV・API・DB保存値は
 * すべてここを参照すること。
 *
 * スコアの意味:
 * - 0〜100 の「リスクスコア」で、高得点ほどリスクが高い。
 * - A = 0〜39（低リスク）
 * - B = 40〜69（中リスク）
 * - C = 70〜100（高リスク）
 *
 * 注意: 「安全スコア」という別尺度が存在する（100 - リスクスコア）。
 * 表示時はどちらの尺度かを混同しないこと。安全スコアへの変換は
 * toSafetyScore / toRiskScore を必ず経由する。
 */

export const RISK_SCORE_MIN = 0;
export const RISK_SCORE_MAX = 100;

/** Aグレードの上限（これ以下はA）。 */
export const GRADE_A_MAX = 39;
/** Bグレードの上限（これを超えるとC）。 */
export const GRADE_B_MAX = 69;

/** グレードの重み（大きいほどリスクが高い）。 */
export const GRADE_ORDER: Record<Grade, number> = {
  A: 0,
  B: 1,
  C: 2,
};

/** グレードの日本語名称（短い表示用）。 */
export const GRADE_LABEL: Record<Grade, string> = {
  A: "低リスク",
  B: "中リスク",
  C: "高リスク",
};

/** グレードの説明文（評価ロジック等で表示する長い説明）。 */
export const GRADE_DESCRIPTION: Record<Grade, string> = {
  A: "低リスク帯。公開情報上では大きな懸念が少なく、標準確認を中心に進める想定です。",
  B: "中リスク帯。営業判断だけで進めず、資料回収や社内レビューを推奨します。",
  C: "高リスク帯。制裁・用途・相手先・国リスクなどの重大論点があり、慎重な確認が必要です。",
};

/** グレードに対応するリスクスコア範囲の表示ラベル。 */
export const GRADE_SCORE_RANGE_LABEL: Record<Grade, string> = {
  A: `0〜${GRADE_A_MAX}`,
  B: `${GRADE_A_MAX + 1}〜${GRADE_B_MAX}`,
  C: `${GRADE_B_MAX + 1}〜${RISK_SCORE_MAX}`,
};

/** バッジ用の色クラス（背景 + 文字色 + 枠線）。 */
export const GRADE_BADGE_CLASS: Record<Grade, string> = {
  A: "bg-tint-emerald text-emerald-400 border-tint-emerald-border",
  B: "bg-tint-amber text-amber-400 border-tint-amber-border",
  C: "bg-tint-rose text-rose-400 border-tint-rose-border",
};

/** 文字色のみのクラス。 */
export const GRADE_TEXT_CLASS: Record<Grade, string> = {
  A: "text-emerald-400",
  B: "text-amber-400",
  C: "text-rose-400",
};

/** プログレスバー用の背景色クラス。 */
export const GRADE_BAR_CLASS: Record<Grade, string> = {
  A: "bg-emerald-400",
  B: "bg-amber-400",
  C: "bg-rose-400",
};

/** リスクスコア（0〜100）を A/B/C グレードへ変換する。 */
export function scoreToGrade(score: number): Grade {
  if (score > GRADE_B_MAX) {
    return "C";
  }

  if (score > GRADE_A_MAX) {
    return "B";
  }

  return "A";
}

/** 複数グレードのうち最もリスクが高いものを返す。 */
export function maxGrade(grades: Grade[]): Grade {
  if (grades.includes("C")) {
    return "C";
  }

  if (grades.includes("B")) {
    return "B";
  }

  return "A";
}

/** 2つのグレードのうちリスクが高い方を返す。 */
export function worseGrade(a: Grade, b: Grade): Grade {
  return GRADE_ORDER[a] >= GRADE_ORDER[b] ? a : b;
}

/** リスクスコアを安全スコア（100 - リスクスコア）へ変換する。 */
export function toSafetyScore(riskScore: number): number {
  return Math.max(0, Math.min(RISK_SCORE_MAX, RISK_SCORE_MAX - riskScore));
}

/** 安全スコア（100 - リスクスコア）をリスクスコアへ戻す。 */
export function toRiskScore(safetyScore: number): number {
  return Math.max(0, Math.min(RISK_SCORE_MAX, RISK_SCORE_MAX - safetyScore));
}
