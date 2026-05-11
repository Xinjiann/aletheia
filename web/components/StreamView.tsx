"use client";

import { useEffect, useRef, useState } from "react";
import type { AletheiaEvent, Finding, Perspective } from "@/lib/types";

interface Props {
  queryId: string;
  question: string;
}

interface ToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
  result?: string;
}

export default function StreamView({ queryId, question }: Props) {
  const [findings, setFindings] = useState<Finding[]>([]);
  const [perspectives, setPerspectives] = useState<Perspective[]>([]);
  const [toolCalls, setToolCalls] = useState<ToolCall[]>([]);
  const [phase, setPhase] = useState<"gathering" | "synthesizing" | "done">("gathering");
  const [error, setError] = useState<string | null>(null);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource(`/api/query/${queryId}/stream`);
    esRef.current = es;

    const handle = (type: AletheiaEvent["type"]) => (e: MessageEvent) => {
      const payload = JSON.parse(e.data);
      const event = { type, payload } as AletheiaEvent;
      switch (event.type) {
        case "finding_added":
          setFindings((prev) => [...prev, event.payload]);
          break;
        case "perspective":
          setPerspectives((prev) => [...prev, event.payload]);
          break;
        case "tool_call":
          setToolCalls((prev) => [...prev, event.payload]);
          break;
        case "tool_result":
          setToolCalls((prev) =>
            prev.map((t) => (t.id === event.payload.id ? { ...t, result: event.payload.summary } : t))
          );
          break;
        case "phase_change":
          setPhase(event.payload.phase === "synthesis" ? "synthesizing" : "gathering");
          break;
        case "done":
          setPhase("done");
          es.close();
          break;
        case "error":
          setError(event.payload.message);
          es.close();
          break;
      }
    };

    const types: AletheiaEvent["type"][] = [
      "iteration_start",
      "model_text",
      "tool_call",
      "tool_result",
      "finding_added",
      "phase_change",
      "perspective",
      "done",
      "error",
    ];
    types.forEach((t) => es.addEventListener(t, handle(t)));

    es.onerror = () => {
      // Browser will auto-reconnect; nothing to do unless we close.
    };

    return () => {
      es.close();
    };
  }, [queryId]);

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <a href="/" className="font-sans-ui text-xs uppercase tracking-widest hover:underline" style={{ color: "var(--muted)" }}>
        ← Aletheia
      </a>

      <h1 className="mt-6 text-2xl leading-snug">{question}</h1>

      <div className="font-sans-ui mt-2 text-xs uppercase tracking-widest" style={{ color: "var(--muted)" }}>
        {phase === "gathering" && "Gathering perspectives…"}
        {phase === "synthesizing" && "Clustering viewpoints…"}
        {phase === "done" && `${perspectives.length} perspectives · ${findings.length} sources`}
      </div>

      {error && (
        <div className="mt-6 rounded-md p-4 font-sans-ui text-sm" style={{ border: "1px solid var(--border)", color: "#c44" }}>
          {error}
        </div>
      )}

      {perspectives.length > 0 && (
        <section className="mt-12">
          <h2 className="font-sans-ui mb-4 text-xs uppercase tracking-widest" style={{ color: "var(--muted)" }}>
            Perspectives
          </h2>
          <div className="space-y-4">
            {perspectives.map((p, i) => (
              <article key={i} className="rounded-md p-5" style={{ border: "1px solid var(--border)" }}>
                <h3 className="text-lg font-medium" style={{ color: "var(--accent)" }}>
                  {p.label}
                </h3>
                <p className="mt-2 text-sm leading-relaxed">{p.summary}</p>
                <div className="font-sans-ui mt-3 flex flex-wrap gap-2 text-xs" style={{ color: "var(--muted)" }}>
                  {p.languages.map((l) => (
                    <span key={l} className="rounded px-2 py-0.5" style={{ border: "1px solid var(--border)" }}>
                      {l}
                    </span>
                  ))}
                  {p.regions.map((r) => (
                    <span key={r} className="rounded px-2 py-0.5" style={{ border: "1px solid var(--border)" }}>
                      {r}
                    </span>
                  ))}
                  <span>· {p.finding_ids.length} sources</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {findings.length > 0 && (
        <section className="mt-12">
          <h2 className="font-sans-ui mb-4 text-xs uppercase tracking-widest" style={{ color: "var(--muted)" }}>
            Raw findings ({findings.length})
          </h2>
          <ul className="space-y-3">
            {findings.map((f) => (
              <li key={f.id} className="text-sm">
                <div className="font-sans-ui text-xs" style={{ color: "var(--muted)" }}>
                  {f.language}{f.region ? ` · ${f.region}` : ""} · {f.source_name ?? new URL(f.source_url).hostname}
                </div>
                <div className="mt-1 italic">"{f.quote}"</div>
                <a
                  href={f.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-sans-ui mt-1 inline-block text-xs hover:underline"
                  style={{ color: "var(--accent)" }}
                >
                  {f.stance} →
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {phase !== "done" && (
        <section className="mt-12">
          <h2 className="font-sans-ui mb-3 text-xs uppercase tracking-widest" style={{ color: "var(--muted)" }}>
            Activity
          </h2>
          <ul className="space-y-1 font-sans-ui text-xs" style={{ color: "var(--muted)" }}>
            {toolCalls.slice(-8).map((t) => (
              <li key={t.id}>
                <span style={{ color: "var(--foreground)" }}>{t.name}</span>(
                {Object.entries(t.input)
                  .slice(0, 2)
                  .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
                  .join(", ")}
                ) {t.result ? "✓" : "…"}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
