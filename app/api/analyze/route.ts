import { NextResponse } from "next/server";
import {
  GoogleGenAI,
  createPartFromUri,
  createUserContent,
} from "@google/genai";
import { analysisSchema } from "@/lib/schema";
import { systemPrompt, userPrompt } from "@/lib/prompt";

export const runtime = "nodejs";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForActiveFile(fileName: string, maxMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    const f: any = await (ai as any).files.get({ name: fileName });
    const state = f?.state || f?.status || f?.file?.state;
    if (state === "ACTIVE") return f;
    await sleep(800);
  }
  throw new Error("File processing timed out. Try smaller video (under 60s).");
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("video") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No video uploaded" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const blob = new Blob([arrayBuffer], { type: file.type || "video/mp4" });

    const uploaded: any = await ai.files.upload({
      file: blob,
      config: { mimeType: file.type || "video/mp4" },
    });

    const uri = uploaded.uri;
    const mimeType: string = uploaded.mimeType || file.type || "video/mp4";

    if (!uri) {
      return NextResponse.json(
        { error: "Upload failed: missing uri" },
        { status: 500 }
      );
    }

    const name = uploaded.name || uploaded.id;
    if (name) await waitForActiveFile(name);
    else await sleep(2000);

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        temperature: 0.3,
      },
      contents: createUserContent([
        createPartFromUri(uri, mimeType),
        userPrompt,
      ]),
    });

    const outText =
      typeof (response as any).text === "function"
        ? (response as any).text()
        : (response as any).text;

    const json = JSON.parse(outText);
    return NextResponse.json(json);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed" }, { status: 500 });
  }
}
