import type { ClassificationCandidate, JudgementState } from "@/lib/compliance/types";

/**
 * リスト規制・該非判定支援（§6）。
 *
 * このモジュールは「法令条件に基づく機械的照合」を提供するものであり、
 * 生成AIによる「AI推定」とは明確に区別される。
 *
 * 【重要・正確性の方針】
 * - 規制カテゴリ・項番は経済産業省「該非判定／貨物・技術のマトリクス表」等の
 *   公開情報に基づく「参考」であり、最終的な該非判定ではない。
 * - 該非判定は輸出者が自ら最新の法令（輸出貿易管理令 別表第1、貨物等省令、
 *   外為令別表）と照合して行うものであり、経済産業省は該非判定を行っていない。
 * - リスト規制品目は原則毎年改正されるため、必ず最新の法令を確認すること。
 * - HSコードは関税分類であり、1〜15項のリスト規制はHSコードでは区切られない。
 *   HSコードと該非判定を混同してはならない。
 */

/** METI 該非判定／マトリクス表ページの最終更新日に基づく基準日。 */
export const CLASSIFICATION_REFERENCE_DATE = "2026-02-18";

export const METI_MATRIX_URL = "https://www.meti.go.jp/policy/anpo/matrix_intro.html";
export const METI_ANPO_URL = "https://www.meti.go.jp/policy/anpo/";
export const METI_LAW_URL = "https://www.meti.go.jp/policy/anpo/law00.html";

export const LIST_REGULATION_LAW_NAME =
  "外国為替及び外国貿易法（外為法）／輸出貿易管理令 別表第1／貨物等省令";

type ControlEntry = {
  itemNumber: string;
  categoryLabel: string;
  condition: string;
  keywords: string[];
  requiredSpecs: string[];
};

/**
 * 代表的な規制カテゴリ（参考）。項番は輸出貿易管理令 別表第1 の構成に基づく。
 * 具体的な仕様の線引き（何mm・何W以上など）は貨物等省令に委ねられるため、
 * ここでは「確認すべき仕様」を示すに留め、数値の断定は行わない。
 */
const CONTROL_ENTRIES: ControlEntry[] = [
  {
    itemNumber: "1項",
    categoryLabel: "武器",
    condition: "銃砲・弾薬・爆発物・軍用車両・軍用航空機とその部分品。",
    keywords: ["武器", "銃", "弾薬", "火薬", "爆発物", "軍用", "防衛装備"],
    requiredSpecs: ["用途", "材質"],
  },
  {
    itemNumber: "2項",
    categoryLabel: "核関連",
    condition: "核燃料物質・核原料物質、原子炉とその附属装置。",
    keywords: ["原子炉", "核燃料", "ウラン", "プルトニウム", "原子力"],
    requiredSpecs: ["用途", "材質"],
  },
  {
    itemNumber: "3項",
    categoryLabel: "化学兵器関連",
    condition: "軍用化学製剤の原料となる物質、その製造に用いる装置。",
    keywords: ["化学製剤", "毒ガス", "神経剤", "化学兵器"],
    requiredSpecs: ["用途", "化学成分"],
  },
  {
    itemNumber: "3の2項",
    categoryLabel: "生物兵器関連",
    condition: "軍用細菌製剤の原料となる生物・毒素、発酵槽・遠心分離機等。",
    keywords: ["生物兵器", "細菌", "毒素", "発酵槽", "遠心分離機"],
    requiredSpecs: ["用途", "容量"],
  },
  {
    itemNumber: "4項",
    categoryLabel: "ミサイル関連",
    condition: "ロケット、無人航空機、多段ロケットの各段等。",
    keywords: ["ミサイル", "ロケット", "無人航空機", "ドローン", "UAV"],
    requiredSpecs: ["用途", "航続距離", "積載量"],
  },
  {
    itemNumber: "5項",
    categoryLabel: "先端材料",
    condition: "ふっ素化合物、芳香族ポリイミド、合金・耐火性金属の粉等。",
    keywords: ["ポリイミド", "ふっ素", "フッ素", "炭素繊維", "合金", "耐火金属"],
    requiredSpecs: ["材質", "化学成分"],
  },
  {
    itemNumber: "6項",
    categoryLabel: "材料加工（工作機械・軸受・積層造形）",
    condition:
      "軸受、数値制御工作機械、積層造形装置等。精度・制御軸数・回転数などの仕様を貨物等省令と照合して判定する。",
    keywords: [
      "工作機械",
      "数値制御",
      "NC工作",
      "マシニング",
      "軸受",
      "ベアリング",
      "積層造形",
      "3Dプリンタ",
      "旋盤",
      "フライス",
    ],
    requiredSpecs: ["精度", "制御軸数", "同時制御軸", "最大回転数"],
  },
  {
    itemNumber: "7項",
    categoryLabel: "エレクトロニクス",
    condition: "集積回路、極低温用冷却装置、FPGAを組み込んだモジュール等。",
    keywords: ["集積回路", "IC", "FPGA", "半導体", "LSI"],
    requiredSpecs: ["動作周波数", "ゲート数", "用途"],
  },
  {
    itemNumber: "8項",
    categoryLabel: "電子計算機",
    condition: "省令で仕様を定める電子計算機とその附属装置。",
    keywords: ["スーパーコンピュータ", "スパコン", "電子計算機", "HPC"],
    requiredSpecs: ["演算性能", "性能値"],
  },
  {
    itemNumber: "9項",
    categoryLabel: "通信関連",
    condition: "伝送通信装置、通信用光ファイバー、フェーズドアレーアンテナ等。",
    keywords: ["伝送通信", "光ファイバー", "光ファイバ", "アンテナ", "フェーズドアレー", "通信装置"],
    requiredSpecs: ["周波数", "帯域", "用途"],
  },
  {
    itemNumber: "10項",
    categoryLabel: "センサー・レーザー",
    condition: "水中探知装置、光検出器、レーザー等。",
    keywords: ["センサー", "レーザー", "レーザ", "光検出器", "水中探知", "ソナー"],
    requiredSpecs: ["検出精度", "波長", "出力"],
  },
  {
    itemNumber: "11項",
    categoryLabel: "航法装置",
    condition: "加速度計、ジャイロスコープ、慣性航法装置等。",
    keywords: ["加速度計", "ジャイロ", "慣性航法", "GPS", "GNSS", "衛星航法", "航法"],
    requiredSpecs: ["精度", "バイアス", "用途"],
  },
  {
    itemNumber: "12項",
    categoryLabel: "海洋関連",
    condition: "潜水艇、水中から物体を回収する装置等。",
    keywords: ["潜水", "水中回収", "ROV", "AUV"],
    requiredSpecs: ["用途", "深度"],
  },
  {
    itemNumber: "13項",
    categoryLabel: "推進装置",
    condition: "ガスタービンエンジン、人工衛星とその部分品等。",
    keywords: ["ガスタービン", "タービンエンジン", "人工衛星", "ロケットエンジン"],
    requiredSpecs: ["出力", "推力", "用途"],
  },
  {
    itemNumber: "14項",
    categoryLabel: "その他",
    condition: "粉末状の金属燃料、火薬・爆薬の前駆物質等。",
    keywords: ["金属燃料", "火薬前駆", "爆薬前駆"],
    requiredSpecs: ["材質", "化学成分"],
  },
  {
    itemNumber: "15項",
    categoryLabel: "機微品目",
    condition: "無機繊維を使った成型品、電波・赤外線の吸収材等。",
    keywords: ["無機繊維", "電波吸収", "赤外線吸収", "ステルス"],
    requiredSpecs: ["材質", "用途"],
  },
];

export type ClassificationInput = {
  productName: string;
  modelNumber: string;
  productSpecs?: string;
};

export type ClassificationResult = {
  candidates: ClassificationCandidate[];
  /** リスト規制（該非判定）の全体状態。 */
  state: JudgementState;
  /** 非該当候補と判定した場合の補足（HSコードとの混同注意）。 */
  note: string;
  referenceDate: string;
};

/**
 * 機械的照合により、該当可能性のある項番候補を抽出する。
 * キーワード一致で候補を挙げ、確認すべき仕様の入力有無を提示する。
 * 最終的な該非判定は行わない（判定支援に留める）。
 */
export function evaluateClassification(input: ClassificationInput): ClassificationResult {
  const specs = (input.productSpecs ?? "").trim();
  const combined = normalize(`${input.productName} ${input.modelNumber} ${specs}`);

  const candidates: ClassificationCandidate[] = [];

  for (const entry of CONTROL_ENTRIES) {
    const matchedKeywords = entry.keywords.filter((keyword) => combined.includes(normalize(keyword)));
    if (matchedKeywords.length === 0) continue;

    const providedSpecs = entry.requiredSpecs.filter((spec) => combined.includes(normalize(spec)));
    const missingSpecs = entry.requiredSpecs.filter((spec) => !combined.includes(normalize(spec)));

    candidates.push({
      itemNumber: entry.itemNumber,
      lawName: LIST_REGULATION_LAW_NAME,
      categoryLabel: entry.categoryLabel,
      condition: entry.condition,
      state: missingSpecs.length > 0 ? "confirmation_required" : "applicable",
      providedSpecs,
      missingSpecs,
      matchedKeywords,
      officialUrl: METI_MATRIX_URL,
      referenceDate: CLASSIFICATION_REFERENCE_DATE,
    });
  }

  let state: JudgementState;
  let note: string;

  if (candidates.length > 0) {
    state = "applicable";
    note =
      "機械的照合により該当可能性のある項番を検出しました。最終判定には貨物等省令との仕様照合と専門家による確認が必要です。";
  } else if (specs.length === 0) {
    state = "unconfirmed";
    note =
      "製品仕様（性能値・精度・材質等）が未入力のため、リスト規制の該当可能性を確認できません。仕様を入力してください。HSコードではなく仕様に基づく判定が必要です。";
  } else {
    state = "non_applicable_candidate";
    note =
      "機械的照合では該当キーワードを検出できませんでした。ただし1〜15項はHSコードでは区切られないため、仕様に基づく確認（16項キャッチオール含む）を引き続き行ってください。";
  }

  return { candidates, state, note, referenceDate: CLASSIFICATION_REFERENCE_DATE };
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/ー/g, "")
    .replace(/\s+/g, "");
}
