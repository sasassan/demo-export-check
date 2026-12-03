import type { RiskDimension } from "@/lib/constants";
import type { Grade } from "@/lib/types";

/**
 * 法令・規制判定と一般取引リスク評価の分離（Phase 2）。
 *
 * A/B/C のリスクスコアとは独立した「判定状態」を管理する。
 * 情報不足を低リスク(A)として処理せず、判定保留・未確認・追加確認必要等を
 * 明示的に保持する。法令上の懸念事項は一般リスクの平均点で相殺しない。
 */

/**
 * 判定状態。リスクスコアの A/B/C とは独立した軸。
 * - applicable: 該当可能性あり
 * - non_applicable_candidate: 非該当候補
 * - confirmation_required: 追加確認必要
 * - pending: 判定保留
 * - unconfirmed: 未確認
 * - not_applicable: 対象外
 * - expert_review: 専門家確認必要
 */
export type JudgementState =
  | "applicable"
  | "non_applicable_candidate"
  | "confirmation_required"
  | "pending"
  | "unconfirmed"
  | "not_applicable"
  | "expert_review";

/** 判定状態の日本語ラベル。 */
export const JUDGEMENT_STATE_LABEL: Record<JudgementState, string> = {
  applicable: "該当可能性あり",
  non_applicable_candidate: "非該当候補",
  confirmation_required: "追加確認必要",
  pending: "判定保留",
  unconfirmed: "未確認",
  not_applicable: "対象外",
  expert_review: "専門家確認必要",
};

/**
 * 判定の出所。AI推定と法令条件に基づく機械的照合を区別する。
 * - mechanical: 法令条件・キーワード・仕様の有無に基づく決定論的な照合
 * - ai_estimation: 生成AIによる推定（根拠はモデルの出力）
 */
export type DeterminationSource = "mechanical" | "ai_estimation";

export const DETERMINATION_SOURCE_LABEL: Record<DeterminationSource, string> = {
  mechanical: "機械的照合",
  ai_estimation: "AI推定",
};

/**
 * 法令・規制判定の項目キー。
 * 一般取引リスク評価（エンドユーザー実在性・UBO・PEPs・国リスク・用途・取引経路等）は
 * 既存の8次元のうち以下を除いたものを「一般リスク」として扱う。
 */
export type LegalDimensionKey =
  | "list_regulation" // リスト規制（貨物・技術の該非判定支援）
  | "catch_all" // キャッチオール規制
  | "sanctions" // 制裁・禁輸措置
  | "license" // 輸出許可要否
  | "bulk_license" // 包括許可制度の適用可能性
  | "foreign_law"; // EAR等の外国法令の適用可能性

/** 法令・規制判定に属する既存リスク次元。 */
export const LEGAL_RISK_DIMENSIONS: RiskDimension[] = ["sanctions", "catchAll"];

/** 一般取引リスク評価に属する既存リスク次元。 */
export const GENERAL_RISK_DIMENSIONS: RiskDimension[] = [
  "endUser",
  "ubo",
  "peps",
  "country",
  "useCase",
  "reputation",
];

export type DimensionCategory = "legal" | "general";

/** 既存リスク次元を法令/一般に分類する。 */
export function categorizeDimension(dimension: RiskDimension): DimensionCategory {
  return LEGAL_RISK_DIMENSIONS.includes(dimension) ? "legal" : "general";
}

export type OfficialReference = {
  /** 参照先の表示名（例: 経済産業省 安全保障貿易管理） */
  label: string;
  /** 公式情報のURL */
  url: string;
};

export type LegalDeterminationItem = {
  key: LegalDimensionKey;
  label: string;
  state: JudgementState;
  /** 判定理由 */
  basis: string;
  source: DeterminationSource;
  officialRef?: OfficialReference;
  /** 基準日（YYYY-MM-DD）。判定の根拠とした公式情報の時点。 */
  referenceDate: string;
  /** 判定を実施した最終確認日時（ISO 8601）。 */
  confirmedAt: string;
};

export type GeneralRiskItem = {
  dimension: RiskDimension;
  label: string;
  grade: Grade;
  score: number;
};

/** 該非判定支援における、該当可能性のある項番候補。 */
export type ClassificationCandidate = {
  /** 項番（例: 「2項」）。参考表示であり、最新の政省令での確認を前提とする。 */
  itemNumber: string;
  /** 関連法令（例: 外国為替及び外国貿易法、輸出貿易管理令） */
  lawName: string;
  /** 規制カテゴリ名（例: 工作機械、半導体製造装置） */
  categoryLabel: string;
  /** 判定条件（確認すべき仕様・性能値） */
  condition: string;
  state: JudgementState;
  /** 入力済みの仕様・根拠 */
  providedSpecs: string[];
  /** 不足している仕様 */
  missingSpecs: string[];
  /** 機械的照合でマッチしたキーワード・仕様 */
  matchedKeywords: string[];
  officialUrl: string;
  referenceDate: string;
};

export type CatchAllAssessment = {
  /** 輸出先国・地域 */
  destinationCountry: string;
  /** 貨物・技術の種別（該非判定結果からの要約） */
  goodsCategory: string;
  /** 客観要件の状態 */
  objectiveRequirement: JudgementState;
  /** インフォーム要件の状態 */
  informRequirement: JudgementState;
  /** 大量破壊兵器関連の懸念フラグ */
  wmdFlag: boolean;
  /** 通常兵器関連の懸念フラグ */
  conventionalWeaponsFlag: boolean;
  /** 外国ユーザーリストとの一致状態 */
  foreignUserList: JudgementState;
  /** 許可制度の案内（個別許可・包括許可） */
  licenseGuidance: string;
  /** 包括許可を利用可能と断定してよいか（企業の保有状況が確認できた場合のみ true） */
  bulkLicenseAssertable: boolean;
  rationale: string;
};

export type MissingInfoKey =
  | "product_specs"
  | "destination"
  | "end_user"
  | "end_use"
  | "transaction_route";

export type MissingInfo = {
  key: MissingInfoKey;
  label: string;
  /** 不足している情報を具体的に提示する文言 */
  prompt: string;
};

export type ComplianceAssessment = {
  /** 法令・規制判定（A/B/Cとは独立した状態） */
  legalDeterminations: LegalDeterminationItem[];
  /** リスト規制・該非判定支援の結果 */
  classification: ClassificationCandidate[];
  /** キャッチオール規制・許可制度の判定 */
  catchAll: CatchAllAssessment | null;
  /** 一般取引リスク評価（スコア・グレードは既存次元を参照） */
  generalRisk: GeneralRiskItem[];
  /** 総合スコアに関わらず独立して表示すべき法令上の警告 */
  independentWarnings: string[];
  /** 不足情報と、具体的に必要な追加情報 */
  missingInfo: MissingInfo[];
  /** AI/外部APIの障害・フォールバック等で判定品質が低下しているか */
  degraded: boolean;
  degradedReason?: string;
  generatedAt: string;
};
