import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
export const runtime = "nodejs";          // ensure Serverless/Node runtime
export const dynamic = "force-dynamic";   // disable static caching for this route

/* ---------- Formatting helper: clean up math steps ---------- */
function formatMathAnswer(raw: string): string {
  let out = (raw || "").trim();

  // 1) Strip LaTeX delimiters
  out = out.replace(/\\\(|\\\)|\\\[|\\\]|\$\$/g, "");
  out = out.replace(/\$/g, "");

  // 2) Remove stray backslashes (but keep \n)
  out = out.replace(/\\(?!n)/g, "");

  // 3) Normalize spacing around equals
  out = out.replace(/\s*=\s*/g, " = ");

  // 4) Break sentences into lines when math is involved
  out = out.replace(/([0-9)x])\s*[,.;:]\s*(?=[0-9(+\-])/g, "$1\n");

  // 5) If arrows are used, split into new lines
  out = out.replace(/\s*(?:->|→)\s*/g, "\n");

  // 6) Collapse excessive blank lines
  out = out.replace(/\n{3,}/g, "\n\n");

  // 7) Clean up each line
  out = out
    .split(/\r?\n/)
    .map((s) => s.trim().replace(/^[•\-]\s*/, ""))
    .filter(Boolean)
    .join("\n");

  return out.trim();
}

/* ---------- Convert ^exponent into Unicode superscripts ---------- */
function toSuperscripts(text: string): string {
  const supMap: Record<string, string> = {
    "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
    "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
    "+": "⁺", "-": "⁻"
  };

  return text.replace(/\^([+-]?\d+)/g, (_, exp: string) =>
    exp.split("").map(ch => supMap[ch] ?? ch).join("")
  );
}

/* ---------- Validate input ---------- */
const schema = z.object({
  question: z.string().min(3),
  marks: z.number().min(1).max(5),
});

/* ---------- Guard: require API key ---------- */
if (!process.env.OPENAI_API_KEY) {
  throw new Error(
    "OPENAI_API_KEY is missing. Add it to .env.local and restart `npm run dev`."
  );
}

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { question, marks } = schema.parse({
      question: body.question,
      marks: Number(body.marks),
    });

    const system =
      "You are a helpful study assistant. Tailor the answer length and depth to exam marks.\n" +
      "Write math steps as plain text equations on separate lines; use caret for exponents (e.g., sin^2θ, x^3). Do NOT use LaTeX.\n" +
      "Output ONLY the solution steps (no preamble or conclusion). Example format:\n" +
      "3x + 5 = 17\n" +
      "3x + 5 - 5 = 17 - 5\n" +
      "3x = 12\n" +
      "x = 4\n\n" +
      "Marks-to-Depth:\n" +
      "1 mark: one crisp line with just the final result if possible.\n" +
      "2 marks: 2–3 lines: key step(s) + final result.\n" +
      "3 marks: short set of steps leading to result.\n" +
      "4 marks: ~5–6 concise steps; include method then result.\n" +
      "5 marks: 8–10 steps with brief reasoning; include a quick check.";

    const user = `Question: ${question}\nTarget marks: ${marks}`;

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.2,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });

    const raw = completion.choices?.[0]?.message?.content?.trim() || "";
    const cleaned = formatMathAnswer(raw);
    const answer = toSuperscripts(cleaned);

    return NextResponse.json({ answer });
  } catch (err: any) {
  console.error("API error:", err);
  const message =
    err?.response?.data?.error?.message ||
    err?.message ||
    "Server error";
  return new NextResponse(message, { status: 500 });
}
}
