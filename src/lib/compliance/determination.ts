import type { DimensionScore, Grade } from "@/lib/types";
import type {
  ComplianceAssessment,
  GeneralRiskItem,
  JudgementState,
  LegalDeterminationItem,
  MissingInfo,
} from "@/lib/compliance/types";
import { GENERAL_RISK_DIMENSIONS } from "@/lib/compliance/types";
import {
  evaluateClassification,
  METI_MATRIX_URL,
} from "@/lib/compliance/classification";
import { evaluateCatchAll, CATCH_ALL_REFERENCE_DATE } from "@/lib/compliance/catch-all";

/**
 * 法令・規制判定と一般取引リスク評価の分離・統合（§4・§5）。
 *
 * - 法令上の懸念事項を一般リスクの平均点で相殺しない。
 * - A/B/C評価と独立した判定状態（該当可能性あり/非該当候補/追加確認必要/
 *   判定保留/未確認/対象外/専門家確認必要）を保持する。
 * - 情報不足を低リスクとして処理しない。不足情報を具体的に提示する。
 * - AI/外部API障害時は degraded=true とし、低リスク判定や正常終了を偽装しない。
 */

export type ComplianceInput = {
  productName: string;
  modelNumber: string;
  destinationCountry: string;
  customerCompanyName: string;
  productSpecs?: string;
  endUse?: string;
  transactionRoute?: string;
  dimensions: DimensionScore[];
  /** AI/外部API障害・フォールバック等で判定品質が低下している場合 true */
  degraded: boolean;
  degradedReason?: string;
};

function findDimension(dimensions: DimensionScore[], dimension: string): DimensionScore | undefined {
  return dimensions.find((d) => d.dimension === dimension);
}

function gradeToJudgementState(grade: Grade): JudgementState {
  if (grade === "C") return "applicable";
  if (grade === "B") return "confirmation_required";
  return "non_applicable_candidate";
}

export function buildComplianceAssessment(input: ComplianceInput): ComplianceAssessment {
  const generatedAt = new Date().toISOString();
  const confirmedAt = generatedAt;

  const classification = evaluateClassification({
    productName: input.productName,
    modelNumber: input.modelNumber,
    productSpecs: input.productSpecs,
  });

  const catchAll = evaluateCatchAll({
    destinationCountry: input.destinationCountry,
    productName: input.productName,
    endUse: input.endUse,
    customerCompanyName: input.customerCompanyName,
  });

  const sanctions = findDimension(input.dimensions, "sanctions");
  const catchAllDim = findDimension(input.dimensions, "catchAll");

  const sanctionsState = sanctions
    ? gradeToJudgementState(sanctions.grade)
    : "unconfirmed";
  const catchAllAiState = catchAllDim
    ? gradeToJudgementState(catchAllDim.grade)
    : "unconfirmed";

  // キャッチオールは、機械的照合（客観要件等）とAI推定（catchAll次元）を統合し、
  // より慎重な方（懸念が高い方）を採用する。
  const catchAllState = worseState(catchAll.objectiveRequirement, catchAllAiState);

  // 輸出許可要否: リスト規制・キャッチオール・制裁のいずれかに懸念があれば追加確認必要。
  const hasLicenseTrigger =
    classification.state === "applicable" ||
    classification.state === "confirmation_required" ||
    catchAll.objectiveRequirement === "applicable" ||
    catchAll.objectiveRequirement === "confirmation_required" ||
    catchAll.wmdFlag ||
    catchAll.conventionalWeaponsFlag ||
    sanctionsState === "applicable" ||
    sanctionsState === "confirmation_required";
  const licenseState: JudgementState = hasLicenseTrigger ? "confirmation_required" : "unconfirmed";

  const legalDeterminations: LegalDeterminationItem[] = [
    {
      key: "list_regulation",
      label: "リスト規制（該非判定）",
      state: classification.state,
      basis: classification.note,
      source: "mechanical",
      officialRef: { label: "経済産業省 該非判定／貨物・技術のマトリクス表", url: METI_MATRIX_URL },
      referenceDate: classification.referenceDate,
      confirmedAt,
    },
    {
      key: "catch_all",
      label: "キャッチオール規制",
      state: catchAllState,
      basis: catchAll.rationale,
      source: "mechanical",
      officialRef: { label: "経済産業省 安全保障貿易管理", url: "https://www.meti.go.jp/policy/anpo/" },
      referenceDate: CATCH_ALL_REFERENCE_DATE,
      confirmedAt,
    },
    {
      key: "sanctions",
      label: "制裁・禁輸措置",
      state: sanctionsState,
      basis: sanctions
        ? `AI推定による制裁リスク評価（グレード ${sanctions.grade}）。${sanctions.rationale}`
        : "制裁リスクの評価結果がありません。",
      source: "ai_estimation",
      officialRef: { label: "経済産業省 安全保障貿易管理", url: "https://www.meti.go.jp/policy/anpo/" },
      referenceDate: CATCH_ALL_REFERENCE_DATE,
      confirmedAt,
    },
    {
      key: "license",
      label: "輸出許可要否",
      state: licenseState,
      basis: hasLicenseTrigger
        ? "リスト規制・キャッチオール・制裁のいずれかに確認すべき論点があるため、輸出許可要否の確認が必要です。"
        : "現時点で許可を要する明確な論点は検出されていませんが、最終判断には仕様・用途・需要者の確認が必要です。",
      source: "mechanical",
      referenceDate: classification.referenceDate,
      confirmedAt,
    },
    {
      key: "bulk_license",
      label: "包括許可の適用可能性",
      state: "unconfirmed",
      basis: "包括許可の利用可否は企業の保有状況が確認できないため断定できません。保有状況を確認の上、適用条件を判断してください。",
      source: "mechanical",
      referenceDate: classification.referenceDate,
      confirmedAt,
    },
    {
      key: "foreign_law",
      label: "外国法令（米国EAR等）の適用可能性",
      state: "unconfirmed",
      basis: "米国EAR等の外国法令は、品目・技術・再輸出の観点から別途確認が必要です。",
      source: "mechanical",
      referenceDate: classification.referenceDate,
      confirmedAt,
    },
  ];

  const generalRisk: GeneralRiskItem[] = GENERAL_RISK_DIMENSIONS.map((dimension) => {
    const found = findDimension(input.dimensions, dimension);
    return {
      dimension,
      label: found?.label ?? dimension,
      grade: found?.grade ?? "A",
      score: found?.score ?? 0,
    };
  }).filter((item) => findDimension(input.dimensions, item.dimension));

  const independentWarnings = buildIndependentWarnings({
    classification,
    catchAll,
    sanctions,
    licenseState,
    degraded: input.degraded,
  });

  const missingInfo = buildMissingInfo({
    destinationCountry: input.destinationCountry,
    customerCompanyName: input.customerCompanyName,
    productSpecs: input.productSpecs,
    endUse: input.endUse,
    transactionRoute: input.transactionRoute,
  });

  return {
    legalDeterminations,
    classification: classification.candidates,
    catchAll,
    generalRisk,
    independentWarnings,
    missingInfo,
    degraded: input.degraded,
    degradedReason: input.degradedReason,
    generatedAt,
  };
}

function buildIndependentWarnings(input: {
  classification: ReturnType<typeof evaluateClassification>;
  catchAll: ReturnType<typeof evaluateCatchAll>;
  sanctions: DimensionScore | undefined;
  licenseState: JudgementState;
  degraded: boolean;
}): string[] {
  const warnings: string[] = [];

  if (input.classification.state === "applicable" || input.classification.state === "confirmation_required") {
    warnings.push(
      "リスト規制への該当可能性が検出されました。総合スコアに関わらず、該非判定と仕様照合を完了してください。",
    );
  }

  if (input.sanctions && input.sanctions.grade === "C") {
    warnings.push(
      "制裁リストとの一致候補があります。総合スコアに関わらず、制裁スクリーニングを完了してください。",
    );
  }

  if (input.catchAll.wmdFlag) {
    warnings.push(
      "大量破壊兵器関連の用途懸念があります。最終用途・最終需要者の確認が必須です。",
    );
  }
  if (input.catchAll.conventionalWeaponsFlag) {
    warnings.push(
      "通常兵器関連の用途懸念があります。最終用途・最終需要者の確認が必須です。",
    );
  }

  if (input.licenseState === "confirmation_required") {
    warnings.push(
      "輸出許可要否が未確定です。総合スコアに関わらず、許可要否の確認を行ってください。",
    );
  }

  if (input.degraded) {
    warnings.push(
      "AI/外部APIの判定がフォールバックまたは失敗状態のため、法令判定を確定できません。低リスクとみなさず、追加確認を行ってください。",
    );
  }

  return warnings;
}

function buildMissingInfo(input: {
  destinationCountry: string;
  customerCompanyName: string;
  productSpecs?: string;
  endUse?: string;
  transactionRoute?: string;
}): MissingInfo[] {
  const result: MissingInfo[] = [];

  if (!(input.productSpecs ?? "").trim()) {
    result.push({
      key: "product_specs",
      label: "製品仕様",
      prompt: "型番に紐づく技術仕様・性能値（精度、出力、周波数、材質、制御方式など）を入力してください。",
    });
  }
  if (!(input.destinationCountry ?? "").trim()) {
    result.push({
      key: "destination",
      label: "輸出先",
      prompt: "輸出先国・地域を特定してください。",
    });
  }
  if (!(input.customerCompanyName ?? "").trim()) {
    result.push({
      key: "end_user",
      label: "最終需要者",
      prompt: "最終需要者（最終エンドユーザー）の正式名称と所在地を確認してください。",
    });
  }
  if (!(input.endUse ?? "").trim()) {
    result.push({
      key: "end_use",
      label: "最終用途",
      prompt: "最終用途（組み込み先装置・最終製品・使用目的）を確認してください。",
    });
  }
  if (!(input.transactionRoute ?? "").trim()) {
    result.push({
      key: "transaction_route",
      label: "取引経路",
      prompt: "取引経路（直接輸出か商社・第三国経由か）を確認してください。",
    });
  }

  return result;
}

/** 2つの判定状態のうち、より慎重（懸念が高い）方を返す。 */
function worseState(a: JudgementState, b: JudgementState): JudgementState {
  const order: JudgementState[] = [
    "not_applicable",
    "non_applicable_candidate",
    "unconfirmed",
    "pending",
    "confirmation_required",
    "applicable",
    "expert_review",
  ];
  return order.indexOf(a) >= order.indexOf(b) ? a : b;
}
