import type { ReactElement } from "react";
import {
  Document,
  type DocumentProps,
  Font,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { JUDGEMENT_STATE_LABEL, DETERMINATION_SOURCE_LABEL } from "@/lib/compliance/types";

Font.register({
  family: "NotoSansJP",
  fonts: [
    {
      src: "https://cdn.jsdelivr.net/fontsource/fonts/noto-sans-jp@latest/japanese-400-normal.ttf",
      fontWeight: 400,
    },
    {
      src: "https://cdn.jsdelivr.net/fontsource/fonts/noto-sans-jp@latest/japanese-700-normal.ttf",
      fontWeight: 700,
    },
  ],
});

type ReportModel = NonNullable<
  ReturnType<typeof import("@/lib/reports/build-report").buildReportModel>
>;

const styles = StyleSheet.create({
  page: {
    padding: 32,
    fontSize: 11,
    lineHeight: 1.5,
    color: "#111827",
    fontFamily: "NotoSansJP",
  },
  title: {
    fontSize: 20,
    marginBottom: 12,
    fontWeight: 700,
  },
  section: {
    marginBottom: 16,
  },
  card: {
    border: "1 solid #d1d5db",
    borderRadius: 6,
    padding: 10,
    marginBottom: 8,
  },
  heading: {
    fontSize: 13,
    marginBottom: 6,
    fontWeight: 700,
  },
  row: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  small: {
    fontSize: 10,
    color: "#4b5563",
  },
});

export function RiskReportPdf({ model }: { model: ReportModel }) {
  return (
    <Document title={`Export Risk Report ${model.caseId}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.title}>Export Risk Navi 調査レポート</Text>
          <Text>案件ID: {model.caseId}</Text>
          <Text>生成日時: {model.generatedAt}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>案件概要</Text>
          <View style={styles.card}>
            <Text>商品名: {model.productName}</Text>
            <Text>型番: {model.modelNumber}</Text>
            <Text>輸出先国: {model.destinationCountry}</Text>
            <Text>顧客企業名: {model.customerCompanyName}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>総合評価</Text>
          <View style={styles.card}>
            <Text>総合評価: {model.overallGrade}</Text>
            <Text>
              調査カバレッジ: {model.investigatedCount} / {model.totalCount} 項目
            </Text>
            <Text>調査済み項目の平均評価点: {model.averageRiskScore} 点</Text>
            {!model.isComplete && (
              <Text>未調査 {model.missingCount} 項目あり（要確認）</Text>
            )}
            <Text>{model.headline}</Text>
            <Text>{model.summary}</Text>
            <Text>{model.reportNarrative}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>重点確認論点</Text>
          {[
            {
              title: "国リスク",
              items: model.dimensions.filter((item) => item.dimension === "country"),
            },
            {
              title: "エンドユーザーリスク",
              items: model.dimensions.filter((item) =>
                ["sanctions", "endUser", "ubo", "peps"].includes(item.dimension),
              ),
            },
            {
              title: "用途リスク",
              items: model.dimensions.filter((item) =>
                ["useCase", "catchAll", "reputation"].includes(item.dimension),
              ),
            },
          ].map((group) => (
            <View style={styles.card} key={group.title}>
              <Text style={styles.heading}>{group.title}</Text>
              {group.items.map((item) => (
                <View key={item.dimension}>
                  <Text>
                    {item.label}: {item.grade} / {item.score}
                  </Text>
                  <Text>{item.rationale}</Text>
                  <Text style={styles.small}>推奨: {item.recommendedAction}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>評価軸</Text>
          {model.dimensions.map((dimension) => (
            <View style={styles.card} key={dimension.dimension}>
              <View style={styles.row}>
                <Text>{dimension.label}</Text>
                <Text>
                  {dimension.grade} / {dimension.score}
                </Text>
              </View>
              <Text>{dimension.rationale}</Text>
              <Text style={styles.small}>推奨: {dimension.recommendedAction}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>主要根拠</Text>
          {model.evidence.map((item) => (
            <View style={styles.card} key={item.id}>
              <Text>{item.title}</Text>
              <Text>{item.summary}</Text>
              <Text style={styles.small}>
                {item.sourceName} / 信頼度 {Math.round(item.confidence * 100)}%
              </Text>
              {item.url ? (
                <Link src={item.url} style={styles.small}>
                  {item.url}
                </Link>
              ) : null}
            </View>
          ))}
        </View>

        {(model.documentSummary || model.relatedClauses.length > 0) && (
          <View style={styles.section}>
            <Text style={styles.heading}>資料読解サポート</Text>
            {model.confidenceLabel ? (
              <View style={styles.card}>
                <Text style={styles.heading}>回答信頼度</Text>
                <Text>{model.confidenceLabel}</Text>
              </View>
            ) : null}
            {model.documentSummary ? (
              <View style={styles.card}>
                <Text style={styles.heading}>資料要約</Text>
                <Text>{model.documentSummary}</Text>
              </View>
            ) : null}
            {model.factHighlights.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.heading}>確認できた事実</Text>
                {model.factHighlights.map((item) => (
                  <Text key={item}>・{item}</Text>
                ))}
              </View>
            ) : null}
            {model.relatedClauses.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.heading}>関連条文・規程</Text>
                {model.relatedClauses.map((item) => (
                  <Text key={item}>・{item}</Text>
                ))}
              </View>
            ) : null}
            {model.citations.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.heading}>根拠引用</Text>
                {model.citations.map((item) => (
                  <View key={`${item.label}-${item.snippet}`}>
                    <Text>{item.label}: {item.snippet}</Text>
                    <Text style={styles.small}>出典種別: {item.sourceType}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        )}

        {model.regulationUpdates.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.heading}>規制アップデート</Text>
            {model.regulationUpdates.map((item) => (
              <View style={styles.card} key={`${item.title}-${item.publishedAt}`}>
                <Text>{item.title}</Text>
                <Text>{item.summary}</Text>
                <Text>{item.impact}</Text>
                <Text style={styles.small}>
                  {item.sourceName} / {item.publishedAt}
                </Text>
                {item.href ? (
                  <Link src={item.href} style={styles.small}>
                    {item.href}
                  </Link>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.heading}>法令・規制判定（独立評価）</Text>
          {model.complianceAssessment ? (
            <View>
              {model.complianceAssessment.independentWarnings.length > 0 ? (
                <View style={styles.card}>
                  <Text style={styles.heading}>総合スコアに関わらず確認が必要な警告</Text>
                  {model.complianceAssessment.independentWarnings.map((warning) => (
                    <Text key={warning}>・{warning}</Text>
                  ))}
                </View>
              ) : null}
              {model.complianceAssessment.degraded ? (
                <View style={styles.card}>
                  <Text>
                    判定品質の注意:{" "}
                    {model.complianceAssessment.degradedReason ??
                      "AI/外部APIの判定がフォールバック状態です。低リスク判定とはみなさないでください。"}
                  </Text>
                </View>
              ) : null}
              {model.complianceAssessment.legalDeterminations.map((item) => (
                <View style={styles.card} key={item.key}>
                  <View style={styles.row}>
                    <Text>{item.label}</Text>
                    <Text>
                      {JUDGEMENT_STATE_LABEL[item.state]}（{DETERMINATION_SOURCE_LABEL[item.source]}）
                    </Text>
                  </View>
                  <Text>{item.basis}</Text>
                  <Text style={styles.small}>
                    基準日: {item.referenceDate} / 確認日時:{" "}
                    {new Date(item.confirmedAt).toLocaleString("ja-JP")}
                  </Text>
                  {item.officialRef ? (
                    <Link src={item.officialRef.url} style={styles.small}>
                      {item.officialRef.label}
                    </Link>
                  ) : null}
                </View>
              ))}
              {model.complianceAssessment.classification.map((candidate) => (
                <View style={styles.card} key={`${candidate.itemNumber}-${candidate.categoryLabel}`}>
                  <Text>
                    {candidate.itemNumber} {candidate.categoryLabel}（
                    {JUDGEMENT_STATE_LABEL[candidate.state]}）
                  </Text>
                  <Text>{candidate.lawName}</Text>
                  <Text>{candidate.condition}</Text>
                  {candidate.missingSpecs.length > 0 ? (
                    <Text>不足している仕様: {candidate.missingSpecs.join("、")}</Text>
                  ) : null}
                  <Text style={styles.small}>基準日: {candidate.referenceDate}</Text>
                </View>
              ))}
              {model.complianceAssessment.catchAll ? (
                <View style={styles.card}>
                  <Text style={styles.heading}>キャッチオール規制・許可制度</Text>
                  <Text>
                    客観要件:{" "}
                    {JUDGEMENT_STATE_LABEL[model.complianceAssessment.catchAll.objectiveRequirement]}
                  </Text>
                  <Text>
                    インフォーム要件:{" "}
                    {JUDGEMENT_STATE_LABEL[model.complianceAssessment.catchAll.informRequirement]}
                  </Text>
                  <Text>
                    外国ユーザーリスト:{" "}
                    {JUDGEMENT_STATE_LABEL[model.complianceAssessment.catchAll.foreignUserList]}
                  </Text>
                  <Text>{model.complianceAssessment.catchAll.rationale}</Text>
                  <Text>許可の案内: {model.complianceAssessment.catchAll.licenseGuidance}</Text>
                </View>
              ) : null}
              {model.complianceAssessment.missingInfo.length > 0 ? (
                <View style={styles.card}>
                  <Text style={styles.heading}>不足情報（追加確認が必要）</Text>
                  {model.complianceAssessment.missingInfo.map((info) => (
                    <Text key={info.key}>
                      ・{info.label}: {info.prompt}
                    </Text>
                  ))}
                </View>
              ) : null}
            </View>
          ) : (
            <Text>法令・規制判定の結果はまだありません。</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>次のアクション</Text>
          {model.nextActions.map((action) => (
            <Text key={action}>・{action}</Text>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>免責事項</Text>
          <View style={styles.card}>
            <Text>
              本サービスは参考情報を提供するものであり、法令上の判断を代替するものではありません。
            </Text>
            <Text>
              最終的な輸出可否の判断は利用者自身の責任で実施してください。
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export function createRiskReportPdf(model: ReportModel): ReactElement<DocumentProps> {
  return <RiskReportPdf model={model} />;
}