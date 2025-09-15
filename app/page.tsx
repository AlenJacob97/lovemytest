"use client";
import { useMemo, useState } from "react";
import { m } from "framer-motion"; // <— motion alias with friendlier TS types
import { Search, Send, Loader2, GraduationCap, History, Sparkles } from "lucide-react";

/* Turn Unicode superscripts into ^digits for backend, and flatten HTML <sup>2</sup> -> ^2 */
function fromSuperscriptsToCaret(text: string): string {
  const supMap: Record<string, string> = {
    "⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁺":"+","⁻":"-"
  };

  // Prefer plain text; if HTML is all we get, strip tags first
  let out = text;

  // Replace HTML <sup>...</sup> to caret exponent (handles some rich-text pastes)
  out = out.replace(/<\s*sup\s*>\s*([+-]?\d+)\s*<\s*\/\s*sup\s*>/gi, "^$1");

  // Remove any remaining HTML tags if user pasted full fragments
  out = out.replace(/<[^>]+>/g, " ");

  // Convert Unicode superscripts to ^digits (e.g., x² -> x^2)
  out = out.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (m) => "^" + m.split("").map(ch => supMap[ch] ?? ch).join(""));

  return out.trim();
}

export default function Page() {
  const [question, setQuestion] = useState("");
  const [marks, setMarks] = useState(3);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyItems, setHistoryItems] = useState<{q:string;m:number;a:string;t:number}[]>([]);

  const disabled = useMemo(() => !question.trim(), [question]);

  const handleAsk = async () => {
    setLoading(true);
    setAnswer("");
    try {
      const res = await fetch("/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim(), marks })
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setAnswer(data.answer || "");
      setHistoryItems((prev) => [{ q: question.trim(), m: marks, a: data.answer || "", t: Date.now() }, ...prev].slice(0,6));
    } catch (err:any) {
      setAnswer(`We couldn't fetch a live answer.\n\nError: ${err?.message || err}`);
    } finally {
      setLoading(false);
    }
  };

  const fill = (q:string) => {
    setQuestion(q);
    setAnswer("");
  };

  return (
    <div className="min-h-screen">
      {/* Nav */}
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-6 w-6" />
          <span className="text-lg font-semibold">LoveMyTest</span>
        </div>
        <div className="hidden items-center gap-3 md:flex">
          <span className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium text-gray-600">Student-friendly</span>
          <span className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium text-gray-600">Answer by marks</span>
          <span className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium text-gray-600">AI-powered</span>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto grid max-w-4xl gap-6 px-6 pb-6 pt-4 text-center">
        <m.h1
          className="text-3xl font-bold tracking-tight md:text-5xl"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          Ask any study question. Get an answer sized for your marks.
        </m.h1>
        <p className="text-gray-600 md:text-lg">
          Built for quick homework help and exam prep — like classic Q&amp;A threads, now instant with AI.
        </p>

        {/* Search Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 md:p-6 shadow-sm">
          <div className="flex flex-col items-stretch gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                className="h-12 w-full rounded-xl border border-gray-300 pl-9 pr-3 text-base outline-none focus:ring-2 focus:ring-indigo-200"
                placeholder="Type or paste a question (e.g., Prove (sin^4θ − cos^4θ + 1) cosec^2θ = 2)"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !disabled) handleAsk(); }}
                onPaste={(e) => {
                  e.preventDefault();
                  const plain = e.clipboardData.getData("text/plain");
                  const html = e.clipboardData.getData("text/html");
                  const normalized = fromSuperscriptsToCaret(plain || html || "");
                  // Insert at caret position for better UX
                  const el = e.target as HTMLInputElement;
                  const start = el.selectionStart ?? question.length;
                  const end = el.selectionEnd ?? question.length;
                  const next = question.slice(0, start) + normalized + question.slice(end);
                  setQuestion(next);
                }}
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="marks" className="text-sm text-gray-600">Marks</label>
              <select
                id="marks"
                className="h-12 rounded-xl border bg-white px-3 text-sm"
                value={marks}
                onChange={(e) => setMarks(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <button
                onClick={handleAsk}
                disabled={disabled || loading}
                className="h-12 rounded-xl bg-black px-5 text-white disabled:opacity-50"
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Thinking…</span>
                ) : (
                  <span className="inline-flex items-center gap-2"><Send className="h-4 w-4" />Ask</span>
                )}
              </button>
            </div>
          </div>

          {/* Helper chips */}
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              "Solve: 3x + 5 = 17",
              "Define Pythagoras theorem",
              "Find derivative of x^3",
              "Explain photosynthesis in short",
              "State Pythagoras theorem"
            ].map((q) => (
              <button
                key={q}
                onClick={() => fill(q)}
                className="rounded-full border px-3 py-1 text-xs text-gray-600 hover:bg-gray-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Answer & Recent */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="md:col-span-2 rounded-2xl border bg-white shadow-sm">
            <div className="border-b p-4">
              <div className="flex items-center gap-2 text-base font-semibold">
                <Sparkles className="h-4 w-4" /> AI Answer
              </div>
            </div>
            <div className="p-4">
              <textarea
                className="min-h-[260px] w-full rounded-xl border p-3 text-sm whitespace-pre-wrap"
                value={answer}
                readOnly
                placeholder="Your answer will appear here sized for the selected marks."
              />
              <div className="mt-3 text-xs text-gray-500">
                Note: Connected to a live backend via <code>/api/answer</code>. Paste detection converts superscripts (², ³) to ^2, ^3 automatically.
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-white shadow-sm">
            <div className="border-b p-4">
              <div className="flex items-center gap-2 text-base font-semibold">
                <History className="h-4 w-4" /> Recent
              </div>
            </div>
            <div className="p-4">
              <ul className="flex flex-col gap-3 text-sm">
                {historyItems.length === 0 && (<li className="text-gray-500">No questions yet. Try a sample above.</li>)}
                {historyItems.map((h) => (
                  <li key={h.t} className="group">
                    <button
                      onClick={() => { setQuestion(h.q); setMarks(h.m); setAnswer(h.a); }}
                      className="flex w-full items-start justify-between gap-2 rounded-lg border p-3 text-left hover:bg-gray-50"
                    >
                      <div>
                        <div className="font-medium">{h.q}</div>
                        <div className="text-xs text-gray-500">Marks: {h.m}</div>
                      </div>
                      <span className="text-xs text-blue-600 opacity-0 group-hover:opacity-100">Load</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto max-w-6xl px-6 pb-10 pt-6 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} LoveMyTest • Prototype for demo purposes
      </footer>
    </div>
  );
}
