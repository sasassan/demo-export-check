import type { EvidenceItem } from "@/lib/types";

/**
 * AI回答の根拠資料照合（§8「根拠資料の照合」）。
 *
 * 生成AIが回答に含める「参照URL」の実在性を、可能な限り機械的に検証する。
 * - 政府機関・国際機関など「公式ソース」のドメインと一致するHTTPS URLのみを
 *   "official"（照合済み）とみなす。
 * - それ以外（URLなし・形式不正・非HTTPS・認証情報/ポート付き・未確認ドメイン）は
 *   "unverified"（未検証）とし、確定情報としては表示しない。
 *
 * 方針:
 * - 法令番号・条項番号の正否はここでは構造的に検証できない（AI出力に正規化された
 *   法令番号フィールドが無い）ため、公式ドメイン照合を主たる機械的検証とし、
 *   プロンプト側でも「架空の法令・URLを記載しない」制約を課す（ai-prompt.ts）。
 * - 実URLへのHTTP疎通確認は行わない。調査パイプラインへのレイテンシ追加と、
 *   任意URLへのアクセスによるSSRFリスクを避けるため、ドメイン照合に限定する。
 */

export type EvidenceVerificationStatus = "official" | "unverified";

export type EvidenceVerification = {
  status: EvidenceVerificationStatus;
  /** 判定理由（UI表示・監査用）。APIキーや内部情報は含めない。 */
  reason: string;
};

/**
 * 公式ソースとして認めるドメイン（輸出管理・制裁・通商規制の一次情報を公開する機関）。
 * サブドメイン（例: www.meti.go.jp）も許可する。
 */
export const OFFICIAL_SOURCE_DOMAINS: readonly string[] = [
  "meti.go.jp", // 経済産業省（安全保障貿易管理・該非判定）
  "cistec.or.jp", // 安全保障貿易情報センター
  "moj.go.jp", // 法務省（外国為替及び外国貿易法の条文公開）
  "elaws.e-gov.go.jp", // e-Gov法令検索
  "ofac.treasury.gov", // 米国財務省OFAC
  "sanctionssearch.ofac.treas.gov", // OFAC制裁検索
  "home.treasury.gov",
  "bis.doc.gov", // 米国商務省 産業安全保障局（BIS）
  "exportcontrol.bis.doc.gov",
  "gov.uk", // 英国政府（輸出管理）
  "europa.eu", // EU
  "eur-lex.europa.eu", // EUR-Lex
  "un.org", // 国連
  "wassenaar.org", // ワッセナー・アレンジメント
  "mtcr.info", // ミサイル技術管理レジーム
] as const;

export function verifyEvidenceUrl(url: string | undefined): EvidenceVerification {
  if (!url || url.trim().length === 0) {
    return {
      status: "unverified",
      reason: "参照URLが提示されていません（AI生成の主張であり機械的照合ができません）。",
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { status: "unverified", reason: "URLの形式が不正です。" };
  }

  if (parsed.protocol !== "https:") {
    return { status: "unverified", reason: "HTTPSではないURLは公式情報として扱いません。" };
  }

  if (parsed.username || parsed.password || parsed.port) {
    return {
      status: "unverified",
      reason: "認証情報またはポート番号を含むURLは公式情報として扱いません。",
    };
  }

  const host = parsed.hostname.toLowerCase();
  const isOfficial = OFFICIAL_SOURCE_DOMAINS.some(
    (domain) => host === domain || host.endsWith(`.${domain}`),
  );

  if (!isOfficial) {
    return {
      status: "unverified",
      reason: "公式ソースとして未確認のドメインです。実在を機械的に確認できません。",
    };
  }

  return { status: "official", reason: "公式ソースのドメインと一致しました。" };
}

/**
 * エビデンス一覧に検証結果を付与する。
 * 純関数であり、元の配列を変更せず新しい配列を返す。
 */
export function applyEvidenceVerification(items: EvidenceItem[]): EvidenceItem[] {
  return items.map((item) => {
    const verification = verifyEvidenceUrl(item.url);
    return {
      ...item,
      verification: verification.status,
      verificationReason: verification.reason,
    };
  });
}
