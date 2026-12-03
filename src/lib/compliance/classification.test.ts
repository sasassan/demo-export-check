import assert from "node:assert/strict";
import { test } from "node:test";

import { evaluateClassification } from "./classification";

test("evaluateClassification: 工作機械キーワードで該当候補を検出し、仕様不足を提示する", () => {
  const result = evaluateClassification({
    productName: "CNC工作機械",
    modelNumber: "MC-500",
    productSpecs: "制御軸 3軸",
  });

  assert.ok(result.candidates.some((c) => c.itemNumber === "6項"));
  const candidate = result.candidates.find((c) => c.itemNumber === "6項")!;
  assert.ok(candidate.missingSpecs.length > 0, "精度等の仕様不足が提示されること");
  assert.ok(candidate.matchedKeywords.includes("工作機械"));
  assert.equal(result.state, "applicable");
});

test("evaluateClassification: 仕様未入力時は未確認として扱う（低リスクにしない）", () => {
  const result = evaluateClassification({
    productName: "精密部品",
    modelNumber: "",
    productSpecs: "",
  });

  assert.equal(result.state, "unconfirmed");
});

test("evaluateClassification: 仕様入力済みでもキーワード不一致なら非該当候補", () => {
  const result = evaluateClassification({
    productName: "文房具",
    modelNumber: "PEN-1",
    productSpecs: "ボールペン 樹脂",
  });

  assert.equal(result.state, "non_applicable_candidate");
});

test("evaluateClassification: 半導体・集積回路キーワードは7項候補", () => {
  const result = evaluateClassification({
    productName: "FPGAモジュール",
    modelNumber: "FG-9",
    productSpecs: "集積回路 動作周波数 1GHz",
  });

  assert.ok(result.candidates.some((c) => c.itemNumber === "7項"));
});
