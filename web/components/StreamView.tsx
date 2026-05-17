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

// ── Icons ──────────────────────────────────────────────────────────────────────

function ChevronDown({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden
      style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease" }}
    >
      <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
      <path d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ── Loading skeleton ────────────────────────────────────────────────────────────

function SkeletonCard({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className="rounded-2xl p-6"
      style={{
        border: "1px solid var(--border)",
        animation: `fade-in 0.4s ease ${delay}ms both`,
      }}
    >
      <div className="shimmer mb-4 h-5 w-2/3 rounded-lg" />
      <div className="shimmer mb-2 h-3.5 w-full rounded" />
      <div className="shimmer mb-2 h-3.5 w-full rounded" />
      <div className="shimmer mb-5 h-3.5 w-3/4 rounded" />
      <div className="flex gap-2">
        <div className="shimmer h-5 w-9 rounded-md" />
        <div className="shimmer h-5 w-9 rounded-md" />
        <div className="shimmer h-5 w-9 rounded-md" />
      </div>
    </div>
  );
}

// ── Perspective card ────────────────────────────────────────────────────────────

function PerspectiveCard({
  p,
  index,
  findings,
}: {
  p: Perspective;
  index: number;
  findings: Finding[];
}) {
  const [expanded, setExpanded] = useState(false);
  const relatedFindings = findings.filter((f) => p.finding_ids.includes(f.id));

  return (
    <article
      className="overflow-hidden rounded-2xl"
      style={{
        border: "1px solid var(--border)",
        boxShadow: "0 2px 8px var(--shadow-sm)",
        animation: `fade-in-up 0.45s ease ${index * 80}ms both`,
      }}
    >
      {/* Accent left bar + content */}
      <div className="flex">
        <div className="w-1 flex-shrink-0" style={{ background: "var(--accent)" }} />
        <div className="flex-1 p-6">
          <h3 className="mb-3 text-xl font-medium leading-snug">{p.label}</h3>
          <p className="font-sans-ui text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
            {p.summary}
          </p>

          {/* Tags */}
          <div className="font-sans-ui mt-4 flex flex-wrap items-center gap-2 text-xs">
            {p.languages.map((l) => (
              <span
                key={l}
                className="rounded-md px-2 py-0.5 font-medium"
                style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}
              >
                {l}
              </span>
            ))}
            {p.regions.map((r) => (
              <span
                key={r}
                className="rounded-md px-2 py-0.5"
                style={{ background: "var(--surface)", color: "var(--muted)" }}
              >
                {r}
              </span>
            ))}
            <span style={{ color: "var(--subtle)" }}>
              · {p.finding_ids.length} {p.finding_ids.length === 1 ? "source" : "sources"}
            </span>
          </div>

          {/* Expandable findings */}
          {relatedFindings.length > 0 && (
            <div className="mt-4">
              <button
                onClick={() => setExpanded((v) => !v)}
                className="font-sans-ui flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-70"
                style={{ color: "var(--muted)" }}
              >
                <ChevronDown open={expanded} />
                {expanded ? "Hide" : "Show"} {relatedFindings.length}{" "}
                {relatedFindings.length === 1 ? "source" : "sources"}
              </button>

              {expanded && (
                <ul
                  className="mt-3 space-y-3"
                  style={{ animation: "fade-in-up 0.2s ease both" }}
                >
                  {relatedFindings.map((f) => (
                    <li
                      key={f.id}
                      className="rounded-xl p-3.5"
                      style={{ background: "var(--surface)" }}
                    >
                      <div
                        className="font-sans-ui mb-1.5 flex items-center gap-2 text-xs"
                        style={{ color: "var(--muted)" }}
                      >
                        <span
                          className="rounded px-1.5 py-px font-medium"
                          style={{ background: "var(--border)", color: "var(--foreground)" }}
                        >
                          {f.language}
                        </span>
                        {f.region && <span>{f.region}</span>}
                        {f.source_name && (
                          <>
                            <span>·</span>
                            <span>{f.source_name}</span>
                          </>
                        )}
                      </div>
                      <p className="mb-2 text-sm leading-relaxed italic">"{f.quote}"</p>
                      <a
                        href={f.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-sans-ui inline-flex items-center gap-1 text-xs font-medium transition-opacity hover:opacity-70"
                        style={{ color: "var(--accent)" }}
                      >
                        {f.stance} →
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

// ── Activity feed (sidebar) ─────────────────────────────────────────────────────

function ActivityFeed({
  toolCalls,
  phase,
  findingsCount,
}: {
  toolCalls: ToolCall[];
  phase: string;
  findingsCount: number;
}) {
  const phaseLabel =
    phase === "gathering"
      ? "Gathering sources"
      : phase === "synthesizing"
      ? "Clustering viewpoints"
      : "Done";

  const isActive = phase !== "done";

  return (
    <div
      className="rounded-2xl p-5"
      style={{ border: "1px solid var(--border)", background: "var(--surface)" }}
    >
      {/* Phase header */}
      <div className="font-sans-ui mb-4 flex items-center gap-2.5">
        {isActive ? (
          <span
            className="inline-block h-2 w-2 flex-shrink-0 rounded-full"
            style={{
              background: "var(--accent)",
              animation: "pulse-soft 1.4s ease-in-out infinite",
            }}
          />
        ) : (
          <span
            className="inline-flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full"
            style={{ background: "var(--accent)", color: "#fff" }}
          >
            <CheckIcon />
          </span>
        )}
        <span className="text-xs font-semibold" style={{ color: "var(--foreground)" }}>
          {phaseLabel}
        </span>
        {findingsCount > 0 && (
          <span className="ml-auto text-xs tabular-nums" style={{ color: "var(--muted)" }}>
            {findingsCount} found
          </span>
        )}
      </div>

      {/* Tool call list */}
      <ul className="space-y-1.5">
        {toolCalls.slice(-12).map((t) => (
          <li
            key={t.id}
            className="font-sans-ui flex items-start gap-2"
            style={{ animation: "slide-in 0.2s ease both" }}
          >
            <span
              className="mt-0.5 flex-shrink-0 text-xs"
              style={{ color: t.result ? "var(--accent)" : "var(--subtle)" }}
            >
              {t.result ? "✓" : "·"}
            </span>
            <span className="truncate text-xs" style={{ color: "var(--muted)" }}>
              <span style={{ color: "var(--foreground)" }}>{t.name}</span>
              {Object.entries(t.input)
                .slice(0, 1)
                .map(([, v]) => (
                  <span key="v" className="opacity-60">
                    {" "}
                    {String(v).slice(0, 40)}
                  </span>
                ))}
            </span>
          </li>
        ))}
        {toolCalls.length === 0 && (
          <li className="font-sans-ui text-xs" style={{ color: "var(--subtle)" }}>
            Agent is starting…
          </li>
        )}
      </ul>
    </div>
  );
}

// ── Phase status bar ────────────────────────────────────────────────────────────

function PhaseBar({
  phase,
  perspectiveCount,
  findingCount,
}: {
  phase: string;
  perspectiveCount: number;
  findingCount: number;
}) {
  return (
    <div className="font-sans-ui flex items-center gap-2.5 text-xs" style={{ color: "var(--muted)" }}>
      {phase !== "done" && (
        <span
          className="inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full"
          style={{
            background: "var(--accent)",
            animation: "pulse-soft 1.4s ease-in-out infinite",
          }}
        />
      )}
      {phase === "gathering" && "Gathering sources across languages…"}
      {phase === "synthesizing" && "Clustering viewpoints…"}
      {phase === "done" && (
        <span>
          <span style={{ color: "var(--foreground)", fontWeight: 500 }}>{perspectiveCount}</span>{" "}
          {perspectiveCount === 1 ? "perspective" : "perspectives"} &nbsp;·&nbsp;{" "}
          <span style={{ color: "var(--foreground)", fontWeight: 500 }}>{findingCount}</span>{" "}
          {findingCount === 1 ? "source" : "sources"}
        </span>
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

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
    <>
      {/* ── Top bar ── */}
      <header
        className="sticky top-0 z-40 backdrop-blur-md"
        style={{ backgroundColor: "var(--bg-glass)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-3.5">
          <a
            href="/"
            className="font-sans-ui flex-shrink-0 text-sm transition-opacity hover:opacity-60"
            style={{ color: "var(--muted)" }}
          >
            ← Aletheia
          </a>
          <div
            className="hidden h-4 w-px flex-shrink-0 sm:block"
            style={{ background: "var(--border)" }}
          />
          <p
            className="hidden flex-1 truncate text-sm sm:block"
            style={{ color: "var(--foreground)" }}
          >
            {question}
          </p>
          <div className="ml-auto flex-shrink-0">
            <PhaseBar
              phase={phase}
              perspectiveCount={perspectives.length}
              findingCount={findings.length}
            />
          </div>
        </div>
      </header>

      {/* ── Page body ── */}
      <main className="mx-auto max-w-6xl px-6 py-10">
        {/* Mobile question display */}
        <h1 className="mb-8 text-2xl leading-snug sm:hidden">{question}</h1>

        {/* Desktop question display */}
        <h1
          className="mb-10 hidden text-3xl leading-snug sm:block"
          style={{ animation: "fade-in-up 0.4s ease both" }}
        >
          {question}
        </h1>

        {/* Error */}
        {error && (
          <div
            className="font-sans-ui mb-8 rounded-2xl p-4 text-sm"
            style={{ border: "1px solid var(--border)", color: "#c44", background: "var(--surface)" }}
          >
            {error}
          </div>
        )}

        {/* Two-column layout */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          {/* ── Main column: perspectives ── */}
          <div className="min-w-0 flex-1">
            {perspectives.length > 0 ? (
              <div className="space-y-4">
                {perspectives.map((p, i) => (
                  <PerspectiveCard key={i} p={p} index={i} findings={findings} />
                ))}
              </div>
            ) : phase !== "done" ? (
              /* Loading skeletons */
              <div className="space-y-4">
                <SkeletonCard delay={0} />
                <SkeletonCard delay={120} />
                <SkeletonCard delay={240} />
              </div>
            ) : (
              <p className="font-sans-ui text-sm" style={{ color: "var(--muted)" }}>
                No perspectives were found.
              </p>
            )}

            {/* All raw findings (collapsed by default) */}
            {findings.length > 0 && phase === "done" && (
              <AllFindingsSection findings={findings} />
            )}
          </div>

          {/* ── Sidebar: activity ── */}
          <div className="lg:w-72 lg:flex-shrink-0">
            <div className="lg:sticky lg:top-24">
              <ActivityFeed
                toolCalls={toolCalls}
                phase={phase}
                findingsCount={findings.length}
              />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

// ── All findings collapsible section ──────────────────────────────────────────

function AllFindingsSection({ findings }: { findings: Finding[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-8" style={{ borderTop: "1px solid var(--border)", paddingTop: "2rem" }}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="font-sans-ui flex w-full items-center justify-between text-sm font-medium transition-opacity hover:opacity-70"
        style={{ color: "var(--muted)" }}
      >
        <span>All sources ({findings.length})</span>
        <ChevronDown open={open} />
      </button>

      {open && (
        <ul
          className="mt-4 space-y-3"
          style={{ animation: "fade-in-up 0.2s ease both" }}
        >
          {findings.map((f) => (
            <li key={f.id} className="text-sm">
              <div
                className="font-sans-ui mb-0.5 flex items-center gap-2 text-xs"
                style={{ color: "var(--muted)" }}
              >
                <span
                  className="rounded px-1.5 py-px font-medium"
                  style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
                >
                  {f.language}
                </span>
                {f.region && <span>{f.region}</span>}
                {f.source_name && (
                  <>
                    <span>·</span>
                    <span>{f.source_name}</span>
                  </>
                )}
              </div>
              <p className="mb-1 italic leading-relaxed">"{f.quote}"</p>
              <a
                href={f.source_url}
                target="_blank"
                rel="noreferrer"
                className="font-sans-ui text-xs font-medium transition-opacity hover:opacity-70"
                style={{ color: "var(--accent)" }}
              >
                {f.stance} →
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
