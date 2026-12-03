import assert from "node:assert/strict";
import { test } from "node:test";

import {
  GRADE_LABEL,
  GRADE_SCORE_RANGE_LABEL,
  RISK_SCORE_MAX,
  RISK_SCORE_MIN,
  maxGrade,
  scoreToGrade,
  toRiskScore,
  toSafetyScore,
} from "./risk-score";

test("scoreToGrade: 境界値 0/39/40/69/70/100 の判定", () => {
  assert.equal(scoreToGrade(0), "A");
  assert.equal(scoreToGrade(39), "A");
  assert.equal(scoreToGrade(40), "B");
  assert.equal(scoreToGrade(69), "B");
  assert.equal(scoreToGrade(70), "C");
  assert.equal(scoreToGrade(100), "C");
});

test("scoreToGrade: A=0〜39 / B=40〜69 / C=70〜100 を全範囲で整合させる", () => {
  for (let score = RISK_SCORE_MIN; score <= 39; score += 1) {
    assert.equal(scoreToGrade(score), "A", `score ${score} should be A`);
  }
  for (let score = 40; score <= 69; score += 1) {
    assert.equal(scoreToGrade(score), "B", `score ${score} should be B`);
  }
  for (let score = 70; score <= RISK_SCORE_MAX; score += 1) {
    assert.equal(scoreToGrade(score), "C", `score ${score} should be C`);
  }
});

test("maxGrade: 最もリスクが高いグレードを返す", () => {
  assert.equal(maxGrade(["A", "B"]), "B");
  assert.equal(maxGrade(["A", "C"]), "C");
  assert.equal(maxGrade(["B", "C"]), "C");
  assert.equal(maxGrade(["A"]), "A");
  assert.equal(maxGrade(["A", "A", "B"]), "B");
});

test("グレード名称とスコア範囲ラベルが正しい", () => {
  assert.equal(GRADE_LABEL.A, "低リスク");
  assert.equal(GRADE_LABEL.B, "中リスク");
  assert.equal(GRADE_LABEL.C, "高リスク");

  assert.equal(GRADE_SCORE_RANGE_LABEL.A, "0〜39");
  assert.equal(GRADE_SCORE_RANGE_LABEL.B, "40〜69");
  assert.equal(GRADE_SCORE_RANGE_LABEL.C, "70〜100");
});

test("安全スコアとリスクスコアは相互変換できる", () => {
  assert.equal(toSafetyScore(0), 100);
  assert.equal(toSafetyScore(100), 0);
  assert.equal(toSafetyScore(70), 30);
  assert.equal(toRiskScore(30), 70);
  assert.equal(toRiskScore(toSafetyScore(55)), 55);
});
