import assert from "node:assert/strict";
import { test } from "node:test";

import { buildComplianceAssessment } from "./determination";
import type { DimensionScore } from "@/lib/types";

function dim(
  dimension: string,
  grade: "A" | "B" | "C",
  score = 0,
  rationale = "根拠",
): DimensionScore {
  return { dimension, label: dimension, score, grade, rationale } as DimensionScore;
}

const BASE_INPUT = {
  productName: "精密工作機械",
  modelNumber: "MC-500",
  destinationCountry: "ドイツ",
  customerCompanyName: "Muster GmbH",
  productSpecs: "位置決め精度 ±5μm、制御軸 3軸",
  endUse: "自動車部品の加工",
  transactionRoute: "直接輸出",
};

test("buildComplianceAssessment: 法令判定と一般リスクを分離して保持する", () => {
  const result = buildComplianceAssessment({
    ...BASE_INPUT,
    dimensions: [dim("sanctions", "C", 85), dim("endUser", "A", 10)],
    degraded: false,
  });

  // 法令判定に6項目が独立して存在する
  assert.equal(result.legalDeterminations.length, 6);
  assert.ok(result.legalDeterminations.some((d) => d.key === "list_regulation"));
  assert.ok(result.legalDeterminations.some((d) => d.key === "catch_all"));
  assert.ok(result.legalDeterminations.some((d) => d.key === "sanctions"));

  // 一般リスクには制裁が含まれず、エンドユーザー等が含まれる
  const generalDimensions = result.generalRisk.map((g) => g.dimension);
  assert.ok(!generalDimensions.includes("sanctions"));
  assert.ok(generalDimensions.includes("endUser"));
});

test("buildComplianceAssessment: 制裁Cは一般リスクの低スコアで相殺されず独立警告になる", () => {
  const result = buildComplianceAssessment({
    ...BASE_INPUT,
    dimensions: [
      dim("sanctions", "C", 90),
      dim("endUser", "A", 5),
      dim("ubo", "A", 5),
      dim("peps", "A", 5),
      dim("country", "A", 5),
      dim("useCase", "A", 5),
      dim("reputation", "A", 5),
      dim("catchAll", "A", 5),
    ],
    degraded: false,
  });

  assert.ok(
    result.independentWarnings.some((w) => w.includes("制裁リストとの一致候補")),
    "制裁Cの独立警告が存在すること",
  );
});

test("buildComplianceAssessment: リスト規制該当可能性は独立警告になる", () => {
  const result = buildComplianceAssessment({
    ...BASE_INPUT,
    dimensions: [],
    degraded: false,
  });

  assert.ok(
    result.independentWarnings.some((w) => w.includes("リスト規制への該当可能性")),
  );
});

test("buildComplianceAssessment: 情報不足は低リスク扱いせず missingInfo に列挙する", () => {
  const result = buildComplianceAssessment({
    productName: "部品",
    modelNumber: "X",
    destinationCountry: "",
    customerCompanyName: "",
    productSpecs: undefined,
    endUse: undefined,
    transactionRoute: undefined,
    dimensions: [],
    degraded: false,
  });

  const keys = result.missingInfo.map((m) => m.key);
  assert.ok(keys.includes("product_specs"));
  assert.ok(keys.includes("destination"));
  assert.ok(keys.includes("end_user"));
  assert.ok(keys.includes("end_use"));
  assert.ok(keys.includes("transaction_route"));
});

test("buildComplianceAssessment: 製品仕様が無い場合は該非判定が未確認になる", () => {
  const result = buildComplianceAssessment({
    ...BASE_INPUT,
    productName: "精密部品",
    modelNumber: "P-1",
    productSpecs: "",
    dimensions: [],
    degraded: false,
  });

  const list = result.legalDeterminations.find((d) => d.key === "list_regulation");
  assert.equal(list?.state, "unconfirmed");
});

test("buildComplianceAssessment: AI障害時は degraded=true とし低リスクを偽装しない", () => {
  const result = buildComplianceAssessment({
    ...BASE_INPUT,
    dimensions: [dim("endUser", "A", 0)],
    degraded: true,
    degradedReason: "全件フォールバック",
  });

  assert.equal(result.degraded, true);
  assert.ok(result.independentWarnings.some((w) => w.includes("フォールバック")));
});

test("buildComplianceAssessment: 包括許可は保有状況未確認のため断定しない", () => {
  const result = buildComplianceAssessment({
    ...BASE_INPUT,
    dimensions: [],
    degraded: false,
  });

  assert.equal(result.catchAll?.bulkLicenseAssertable, false);
});
