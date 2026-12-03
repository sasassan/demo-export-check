import assert from "node:assert/strict";
import { test } from "node:test";

import {
  applyEvidenceVerification,
  verifyEvidenceUrl,
} from "./evidence-verification";
import type { EvidenceItem } from "@/lib/types";

function evidence(url?: string): EvidenceItem {
  return {
    id: "e1",
    dimension: "sanctions",
    title: "title",
    summary: "summary",
    sourceName: "source",
    sourceType: "ai",
    url,
    confidence: 0.8,
    riskLevel: "medium",
    capturedAt: new Date().toISOString(),
  };
}

test("verifyEvidenceUrl: 公式ドメインのHTTPS URLを official と判定する", () => {
  assert.equal(
    verifyEvidenceUrl("https://www.meti.go.jp/policy/anpo/index.html").status,
    "official",
  );
  assert.equal(
    verifyEvidenceUrl("https://ofac.treasury.gov/sanctions-programs-and-country-information")
      .status,
    "official",
  );
  assert.equal(
    verifyEvidenceUrl("https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32021R0821")
      .status,
    "official",
  );
});

test("verifyEvidenceUrl: サブドメインも公式ドメインとして認める", () => {
  assert.equal(
    verifyEvidenceUrl("https://sanctionssearch.ofac.treas.gov/").status,
    "official",
  );
});

test("verifyEvidenceUrl: 未確認ドメイン・非HTTPS・不正URLを unverified とする", () => {
  assert.equal(verifyEvidenceUrl("https://example.com/regulation").status, "unverified");
  assert.equal(verifyEvidenceUrl("http://www.meti.go.jp/policy").status, "unverified");
  assert.equal(verifyEvidenceUrl("not-a-url").status, "unverified");
  assert.equal(verifyEvidenceUrl(undefined).status, "unverified");
  assert.equal(verifyEvidenceUrl("").status, "unverified");
});

test("verifyEvidenceUrl: 認証情報・ポート付きURLを unverified とする", () => {
  assert.equal(
    verifyEvidenceUrl("https://user:pass@www.meti.go.jp/policy").status,
    "unverified",
  );
  assert.equal(verifyEvidenceUrl("https://www.meti.go.jp:8443/policy").status, "unverified");
});

test("applyEvidenceVerification: 元配列を変更せず検証結果を付与する", () => {
  const input = [evidence("https://www.meti.go.jp/x"), evidence("https://evil.example/x")];
  const result = applyEvidenceVerification(input);

  assert.equal(result[0].verification, "official");
  assert.equal(result[1].verification, "unverified");
  assert.ok(result[1].verificationReason);
  // 元配列は変更されない
  assert.equal(input[0].verification, undefined);
  assert.equal(input[1].verification, undefined);
});
