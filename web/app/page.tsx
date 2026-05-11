"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const EXAMPLES = [
  "How is the war in Ukraine reported across Russian, English, and Chinese media?",
  "Why are people leaving X for alternatives — what do users in different regions say?",
  "电动车出口对欧洲意味着什么？",
];

export default function Home() {
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(q: string) {
    if (!q.trim() || submitting) return;
    setSubmitting(true);
    try {
      const resp = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q.trim() }),
      });
      if (!resp.ok) throw new Error(`status ${resp.status}`);
      const data = await resp.json();
      router.push(`/q/${data.id}`);
    } catch (e) {
      setSubmitting(false);
      alert(`Failed: ${e}`);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-6 pt-32 pb-16">
      <header className="mb-16">
        <h1 className="text-5xl tracking-tight" style={{ color: "var(--accent)" }}>
          Aletheia
        </h1>
        <p className="mt-3 text-base font-sans-ui" style={{ color: "var(--muted)" }}>
          Unconcealment. See how a topic looks from every angle the algorithm hides.
        </p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(question);
        }}
        className="mb-10"
      >
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about a topic, claim, or event…"
          rows={3}
          disabled={submitting}
          className="font-sans-ui w-full resize-none rounded-md bg-transparent p-4 text-lg outline-none transition focus:ring-1"
          style={{
            border: "1px solid var(--border)",
          }}
        />
        <button
          type="submit"
          disabled={submitting || !question.trim()}
          className="font-sans-ui mt-3 rounded-md px-5 py-2 text-sm font-medium transition disabled:opacity-40"
          style={{ background: "var(--accent)", color: "var(--background)" }}
        >
          {submitting ? "Starting…" : "Reveal perspectives"}
        </button>
      </form>

      <section>
        <p className="font-sans-ui mb-3 text-xs uppercase tracking-widest" style={{ color: "var(--muted)" }}>
          Examples
        </p>
        <ul className="space-y-2">
          {EXAMPLES.map((ex) => (
            <li key={ex}>
              <button
                onClick={() => submit(ex)}
                disabled={submitting}
                className="font-sans-ui text-left text-sm leading-relaxed transition hover:underline disabled:opacity-40"
                style={{ color: "var(--muted)" }}
              >
                — {ex}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
