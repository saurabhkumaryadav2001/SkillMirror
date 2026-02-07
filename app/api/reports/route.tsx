import { NextResponse } from "next/server";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer";

export const runtime = "nodejs";

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 12 },
  title: { fontSize: 20, marginBottom: 8 },
  sectionTitle: { fontSize: 14, marginTop: 14, marginBottom: 6 },
  box: {
    padding: 10,
    border: "1px solid #ddd",
    borderRadius: 6,
    marginBottom: 8,
  },
  line: { marginBottom: 4 },
  muted: { color: "#666", fontSize: 10 },
});

function safe(v: any) {
  if (v === null || v === undefined) return "";
  return typeof v === "string" ? v : JSON.stringify(v);
}

export async function POST(req: Request) {
  try {
    const data = await req.json();

    const Doc = (
      <Document>
        <Page size="A4" style={styles.page}>
          <Text style={styles.title}>SkillMirror Report</Text>
          <Text style={styles.muted}>
            Generated: {new Date().toLocaleString()}
          </Text>

          <Text style={styles.sectionTitle}>Scores</Text>
          <View style={styles.box}>
            <Text style={styles.line}>
              Focus: {data?.scores?.focus ?? "-"} / 100
            </Text>
            <Text style={styles.line}>
              Efficiency: {data?.scores?.efficiency ?? "-"} / 100
            </Text>
            <Text style={styles.line}>
              Learning: {data?.scores?.learning ?? "-"} / 100
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Session Summary</Text>
          <View style={styles.box}>
            <Text>{safe(data?.summary)}</Text>
          </View>

          <Text style={styles.sectionTitle}>Micro Lesson</Text>
          <View style={styles.box}>
            <Text style={styles.line}>
              Title: {safe(data?.microLesson?.title)}
            </Text>
            <Text style={styles.line}>
              Duration: {safe(data?.microLesson?.durationSec)}s
            </Text>

            <Text style={{ marginTop: 6, marginBottom: 4 }}>Key Points:</Text>
            {(data?.microLesson?.keyPoints || []).slice(0, 6).map(
              (p: string, i: number) => (
                <Text key={i} style={styles.line}>
                  {i + 1}. {safe(p)}
                </Text>
              )
            )}

            <Text style={{ marginTop: 8 }}>
              Practice: {safe(data?.microLesson?.practiceTask)}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Top Improvements</Text>
          {(data?.improvements || []).slice(0, 6).map((it: any, i: number) => (
            <View key={i} style={styles.box}>
              <Text style={styles.line}>{i + 1}) {safe(it?.issue)}</Text>
              <Text style={styles.line}>Why: {safe(it?.whyItMatters)}</Text>
              <Text style={styles.line}>Fix: {safe(it?.fix)}</Text>
            </View>
          ))}

          <Text style={styles.sectionTitle}>Tomorrow Plan</Text>
          <View style={styles.box}>
            {(data?.tomorrowPlan || []).slice(0, 10).map((t: string, i: number) => (
              <Text key={i} style={styles.line}>
                {i + 1}. {safe(t)}
              </Text>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Timeline (first 12)</Text>
          <View style={styles.box}>
            {(data?.timeline || []).slice(0, 12).map((t: any, i: number) => (
              <Text key={i} style={styles.line}>
                [{t?.timestampSec ?? 0}s] {safe(t?.eventType)} - {safe(t?.detail)}
              </Text>
            ))}
          </View>
        </Page>
      </Document>
    );

    // ✅ Correct: toBlob -> arrayBuffer -> Uint8Array
    const blob = await pdf(Doc).toBlob();
    const ab = await blob.arrayBuffer();
    const body = new Uint8Array(ab);

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="skillmirror-report.pdf"`,
      },
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "PDF Failed" },
      { status: 500 }
    );
  }
}
