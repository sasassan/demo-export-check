import type { CatchAllAssessment, JudgementState } from "@/lib/compliance/types";
import { METI_ANPO_URL, METI_MATRIX_URL } from "@/lib/compliance/classification";

/**
 * キャッチオール規制・許可制度の判定支援（§7）。
 *
 * 外為法上のキャッチオール規制（輸出貿易管理令 別表第1 16項）は、
 * 1〜15項のリスト規制に該当しない貨物を対象に、仕向地・用途・需要者に応じて
 * 許可要否を判断する補完的な規制である。ここではその判定構造を提示し、
 * 個別許可・包括許可の適用条件を整理する。
 *
 * 【重要】
 * - 包括許可は、企業が当該包括許可を実際に保有していることが確認できた場合に
 *   のみ「利用可能」と断定できる。保有状況が確認できない限り断定しない。
 * - 外国ユーザーリストとの照合は、経済産業省が公表する最新のリストで行うこと。
 */

/** キャッチオール規制（16項）の判定基準日。 */
export const CATCH_ALL_REFERENCE_DATE = "2026-02-18";

/** 客観要件の対象となる「特定国」（国連安保理決議等に基づき懸念が高い国）。参考。 */
const HIGH_CONCERN_COUNTRIES = [
  "北朝鮮",
  "イラン",
  "イラク",
  "リビア",
  "シリア",
  "アフガニスタン",
];

/** 制裁・輸出規制上特に注意が必要な国・地域（参考）。 */
const SANCTION_RISK_COUNTRIES = [
  "ロシア",
  "ベラルーシ",
  "北朝鮮",
  "イラン",
  "シリア",
  "ミャンマー",
];

/** 輸出令 別表第3（いわゆるホワイト国・グループA）の代表例。網羅的ではない点に注意。 */
const GROUP_A_EXAMPLES = [
  "アメリカ",
  "米国",
  "カナダ",
  "イギリス",
  "英国",
  "フランス",
  "ドイツ",
  "イタリア",
  "オランダ",
  "ベルギー",
  "ルクセンブルク",
  "スペイン",
  "ポルトガル",
  "スウェーデン",
  "ノルウェー",
  "デンマーク",
  "フィンランド",
  "アイルランド",
  "オーストリア",
  "ギリシャ",
  "オーストラリア",
  "ニュージーランド",
  "スイス",
  "韓国",
  "アルゼンチン",
  "チェコ",
  "ハンガリー",
  "ポーランド",
];

/** WMD（大量破壊兵器）関連の用途を示唆するキーワード（参考）。 */
const WMD_KEYWORDS = [
  "大量破壊兵器",
  "核兵器",
  "核開発",
  "ミサイル開発",
  "化学兵器",
  "生物兵器",
  "WMD",
  "原子力発電所",
  "核施設",
];

/** 通常兵器関連の用途を示唆するキーワード（参考）。 */
const CONVENTIONAL_WEAPONS_KEYWORDS = [
  "軍用",
  "軍事",
  "兵器",
  "弾薬",
  "戦車",
  "戦闘機",
  "軍需",
  "防衛装備",
];

export type CatchAllInput = {
  destinationCountry: string;
  productName: string;
  endUse?: string;
  customerCompanyName: string;
};

export function evaluateCatchAll(input: CatchAllInput): CatchAllAssessment {
  const destination = input.destinationCountry;
  const endUse = (input.endUse ?? "").trim();
  const goodsText = normalize(`${input.productName} ${endUse}`);

  const isHighConcern = HIGH_CONCERN_COUNTRIES.some((c) => destination.includes(c));
  const isSanctionRisk = SANCTION_RISK_COUNTRIES.some((c) => destination.includes(c));
  const isGroupAExample = GROUP_A_EXAMPLES.some((c) => destination.includes(c));

  const wmdFlag =
    isHighConcern || WMD_KEYWORDS.some((k) => goodsText.includes(normalize(k)));
  const conventionalWeaponsFlag = CONVENTIONAL_WEAPONS_KEYWORDS.some((k) =>
    goodsText.includes(normalize(k)),
  );

  // 客観要件: 非ホワイト国向けの一般貨物（食品・木材等を除く）は、用途・需要者の
  // 確認が客観要件となる。ホワイト国向けは原則客観要件なし（インフォーム要件のみ）。
  let objectiveRequirement: JudgementState;
  if (isSanctionRisk || isHighConcern) {
    objectiveRequirement = "applicable";
  } else if (isGroupAExample) {
    objectiveRequirement = "not_applicable";
  } else {
    objectiveRequirement = "confirmation_required";
  }

  // インフォーム要件: 経産大臣から通知を受けた場合に発生。通知の有無は確認できないため保留。
  const informRequirement: JudgementState = "unconfirmed";

  const foreignUserList: JudgementState = "unconfirmed";

  const hasWeaponConcern = wmdFlag || conventionalWeaponsFlag;
  const licenseGuidance = buildLicenseGuidance({
    hasWeaponConcern,
    isSanctionRisk,
    isHighConcern,
  });

  const rationale = buildRationale({
    destination,
    isGroupAExample,
    isSanctionRisk,
    isHighConcern,
    hasWeaponConcern,
    endUseMissing: endUse.length === 0,
  });

  return {
    destinationCountry: destination,
    goodsCategory: input.productName,
    objectiveRequirement,
    informRequirement,
    wmdFlag,
    conventionalWeaponsFlag,
    foreignUserList,
    licenseGuidance,
    bulkLicenseAssertable: false,
    rationale,
  };
}

function buildLicenseGuidance(input: {
  hasWeaponConcern: boolean;
  isSanctionRisk: boolean;
  isHighConcern: boolean;
}): string {
  if (input.isSanctionRisk || input.isHighConcern || input.hasWeaponConcern) {
    return "個別許可の要否を確認してください。包括許可の保有状況が確認できていないため、包括許可を利用可能とは断定しません。";
  }
  return "個別許可または包括許可の適用可否を確認してください。包括許可を利用する場合は、当該包括許可の保有状況を確認してください。";
}

function buildRationale(input: {
  destination: string;
  isGroupAExample: boolean;
  isSanctionRisk: boolean;
  isHighConcern: boolean;
  hasWeaponConcern: boolean;
  endUseMissing: boolean;
}): string {
  const parts: string[] = [];
  if (input.isHighConcern) {
    parts.push("輸出先はキャッチオール規制の客観要件が特に厳格に適用される懸念国です。");
  } else if (input.isSanctionRisk) {
    parts.push("輸出先は制裁・輸出規制上注意が必要な国です。");
  } else if (input.isGroupAExample) {
    parts.push("輸出先はホワイト国（グループA）の代表例に該当し、原則として客観要件はありません。");
  } else {
    parts.push("輸出先の国区分（別表第3 ホワイト国か否か）を最新の法令で確認してください。");
  }
  if (input.hasWeaponConcern) {
    parts.push("大量破壊兵器または通常兵器開発等への転用懸念があるため、最終用途・最終需要者の確認が必須です。");
  }
  if (input.endUseMissing) {
    parts.push("最終用途が未入力のため、客観要件・インフォーム要件の判定精度が低下しています。");
  }
  return parts.join("");
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/ー/g, "").replace(/\s+/g, "");
}

export { CATCH_ALL_REFERENCE_DATE as CATCH_ALL_REF, METI_ANPO_URL, METI_MATRIX_URL };
