"use client";

import { useState, useRef, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";

// ── Types ──────────────────────────────────────────────────────────────────────

type Category = "All" | "Geopolitics" | "Technology" | "Economy" | "Society" | "Environment";

interface Topic {
  id: number;
  category: Exclude<Category, "All">;
  title: string;
  description: string;
  languages: string[];
  query: string;
  trending?: boolean;
}

// ── Static data ────────────────────────────────────────────────────────────────

const CATEGORIES: Category[] = ["All", "Geopolitics", "Technology", "Economy", "Society", "Environment"];

const CATEGORY_DOT: Record<string, string> = {
  Geopolitics: "#6b8cba",
  Technology:  "#8a6fc4",
  Economy:     "#5aa07a",
  Society:     "#c4785a",
  Environment: "#6aaa8a",
};

const TOPICS: Topic[] = [
  {
    id: 1,
    category: "Geopolitics",
    title: "Ukraine–Russia War",
    description: "How peace narratives, territorial claims, and humanitarian framing diverge across continents",
    languages: ["EN", "RU", "UK", "ZH", "DE"],
    query: "How is the Ukraine-Russia war being framed differently across countries and languages?",
    trending: true,
  },
  {
    id: 2,
    category: "Geopolitics",
    title: "Taiwan Strait Tensions",
    description: "What Beijing, Taipei, and Washington each consider the status quo — three irreconcilable realities",
    languages: ["ZH", "EN", "JA", "DE"],
    query: "How do China, Taiwan, and the US each frame the Taiwan Strait situation?",
    trending: true,
  },
  {
    id: 3,
    category: "Geopolitics",
    title: "Gaza and International Law",
    description: "What counts as self-defence, what counts as collective punishment — and who gets to decide",
    languages: ["EN", "AR", "HE", "FR", "ZH"],
    query: "How are different countries framing the Gaza conflict through the lens of international law?",
    trending: true,
  },
  {
    id: 4,
    category: "Technology",
    title: "AI Regulation Divergence",
    description: "EU's risk-based rules, China's content controls, and America's light-touch approach — all on the same technology",
    languages: ["EN", "ZH", "DE", "FR"],
    query: "How are different governments approaching AI regulation and what are the key philosophical differences?",
  },
  {
    id: 5,
    category: "Technology",
    title: "TikTok and National Security",
    description: "Is it a cultural threat, a data risk, or a geopolitical weapon? Depends entirely who you ask",
    languages: ["EN", "ZH", "KO"],
    query: "How is the TikTok ban debate framed differently in the US, China, and other countries?",
  },
  {
    id: 6,
    category: "Technology",
    title: "Semiconductor Wars",
    description: "Chips as the new oil: export controls, supply chains, and who gets to build the future",
    languages: ["EN", "ZH", "JA", "KO", "DE"],
    query: "How do the US, China, and other countries view the global semiconductor technology competition?",
  },
  {
    id: 7,
    category: "Economy",
    title: "US–China Trade War",
    description: "Tariffs, decoupling, and who bears the cost — seen from Beijing, Washington, and the Global South",
    languages: ["EN", "ZH", "ES", "PT"],
    query: "How do the US and China each frame the ongoing trade war and its global economic effects?",
    trending: true,
  },
  {
    id: 8,
    category: "Economy",
    title: "BRICS and Dedollarization",
    description: "Is the dollar's dominance ending? Optimism from Moscow, caution from economists, silence from markets",
    languages: ["EN", "RU", "ZH", "PT", "HI"],
    query: "What are different global perspectives on BRICS dedollarization and the future of the US dollar?",
  },
  {
    id: 9,
    category: "Society",
    title: "Immigration in Europe",
    description: "Economic necessity, security threat, or humanitarian duty — three framings of the same movement of people",
    languages: ["EN", "DE", "FR", "IT", "PL"],
    query: "How is immigration being framed in different European countries and what does that reveal?",
  },
  {
    id: 10,
    category: "Society",
    title: "Vaccine Hesitancy Roots",
    description: "What drives distrust varies radically by country, history, and political context — rarely what you'd expect",
    languages: ["EN", "FR", "DE", "RU", "PT"],
    query: "What are the different cultural and political factors driving vaccine hesitancy in various countries?",
  },
  {
    id: 11,
    category: "Environment",
    title: "Nuclear Energy Renaissance",
    description: "Saviour technology or unjustified risk? An opinion shaped heavily by geography and collective memory",
    languages: ["EN", "FR", "DE", "JA", "ZH"],
    query: "How do different countries view nuclear energy as a climate solution given their histories?",
  },
  {
    id: 12,
    category: "Environment",
    title: "China's Green Energy Surge",
    description: "Climate leader or solar panel monopolist? Two readings of the same trillion-dollar investment surge",
    languages: ["EN", "ZH", "DE", "FR"],
    query: "How is China's massive renewable energy investment viewed differently around the world?",
  },
];

const EXAMPLES = [
  "How is the Ukraine war framed in Russia vs Western media?",
  "What do Chinese and American outlets say differently about AI?",
  "How does the Global South view Western sanctions on Russia?",
];

// ── Icons ──────────────────────────────────────────────────────────────────────

function ArrowRight() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path d="M2 6h8M7 3l3 3-3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 9l3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function SearchForm({ onSubmit, loading }: { onSubmit: (q: string) => void; loading: boolean }) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  function submit() {
    const q = value.trim();
    if (q && !loading) onSubmit(q);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function onChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setValue(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }

  return (
    <div
      className="overflow-hidden rounded-2xl transition-shadow duration-200 focus-within:shadow-lg"
      style={{
        background: "var(--card)",
        border: "1.5px solid var(--border)",
        boxShadow: "0 4px 24px var(--shadow-sm), 0 1px 4px var(--shadow-sm)",
      }}
    >
      <textarea
        ref={ref}
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder="Ask about a topic, claim, or event…"
        disabled={loading}
        rows={2}
        className="font-sans-ui w-full resize-none bg-transparent px-5 pt-5 pb-2 text-base outline-none placeholder:opacity-40 disabled:opacity-60"
        style={{ color: "var(--foreground)", minHeight: "84px", maxHeight: "220px" }}
      />
      <div className="flex items-center gap-3 px-5 pb-4 pt-1">
        <span className="font-sans-ui hidden sm:block text-xs" style={{ color: "var(--subtle)" }}>
          <kbd
            className="rounded px-1.5 py-0.5 text-xs"
            style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
          >
            ↵
          </kbd>{" "}
          to search &nbsp;·&nbsp; Shift+↵ for newline
        </span>
        <button
          onClick={submit}
          disabled={!value.trim() || loading}
          className="font-sans-ui ml-auto flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-150 disabled:opacity-40 hover:opacity-90 active:scale-95"
          style={{ background: "var(--accent)", color: "#fff" }}
        >
          {loading ? (
            <>
              <span
                className="inline-block h-3.5 w-3.5 flex-shrink-0 rounded-full border-2"
                style={{
                  borderColor: "rgba(255,255,255,0.3)",
                  borderTopColor: "#fff",
                  animation: "spin 0.7s linear infinite",
                }}
              />
              Searching
            </>
          ) : (
            <>
              <SearchIcon />
              Explore
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function CategoryFilter({ active, onChange }: { active: Category; onChange: (c: Category) => void }) {
  return (
    <div className="font-sans-ui flex items-center gap-2 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
      {CATEGORIES.map((cat) => (
        <button
          key={cat}
          onClick={() => onChange(cat)}
          className="flex-shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200"
          style={
            active === cat
              ? { background: "var(--foreground)", color: "var(--background)" }
              : { background: "var(--surface)", color: "var(--muted)" }
          }
        >
          {cat}
        </button>
      ))}
    </div>
  );
}

function TopicCard({ topic, onSelect }: { topic: Topic; onSelect: (q: string) => void }) {
  return (
    <button
      onClick={() => onSelect(topic.query)}
      className="card-hover group flex w-full flex-col items-start rounded-2xl p-5 text-left"
      style={{
        background: "var(--card)",
        border: "1px solid var(--border)",
        boxShadow: "0 1px 4px var(--shadow-sm)",
      }}
    >
      {/* Category row */}
      <div className="font-sans-ui mb-3 flex items-center gap-2">
        <span
          className="inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full"
          style={{ background: CATEGORY_DOT[topic.category] }}
        />
        <span className="text-xs font-medium uppercase tracking-widest" style={{ color: "var(--muted)" }}>
          {topic.category}
        </span>
        {topic.trending && (
          <span
            className="ml-0.5 rounded-full px-1.5 py-px text-xs font-medium"
            style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}
          >
            Trending
          </span>
        )}
      </div>

      {/* Title */}
      <h3 className="mb-2 text-base font-medium leading-snug" style={{ color: "var(--foreground)" }}>
        {topic.title}
      </h3>

      {/* Description */}
      <p className="font-sans-ui mb-4 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
        {topic.description}
      </p>

      {/* Footer */}
      <div className="font-sans-ui mt-auto flex w-full items-center justify-between">
        <div className="flex flex-wrap gap-1">
          {topic.languages.map((lang) => (
            <span
              key={lang}
              className="rounded-md px-1.5 py-0.5 text-xs"
              style={{ background: "var(--surface)", color: "var(--muted)" }}
            >
              {lang}
            </span>
          ))}
        </div>
        <span
          className="flex items-center gap-1 text-xs font-medium transition-all duration-200 group-hover:gap-1.5"
          style={{ color: "var(--accent)" }}
        >
          Explore <ArrowRight />
        </span>
      </div>
    </button>
  );
}

function SiteHeader() {
  return (
    <header
      className="sticky top-0 z-40 backdrop-blur-md"
      style={{ backgroundColor: "var(--bg-glass)", borderBottom: "1px solid var(--border)" }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        <div className="flex items-center gap-3">
          <span className="text-base font-medium tracking-tight" style={{ color: "var(--foreground)" }}>
            Aletheia
          </span>
          <span className="hidden sm:inline font-sans-ui text-xs" style={{ color: "var(--subtle)" }}>
            ἀλήθεια
          </span>
        </div>
        <a
          href="https://github.com/xinjiann/aletheia"
          target="_blank"
          rel="noopener noreferrer"
          className="font-sans-ui text-sm transition-opacity hover:opacity-60"
          style={{ color: "var(--muted)" }}
        >
          GitHub
        </a>
      </div>
    </header>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Ask anything",
      body: "Type a question about any event, claim, or topic in natural language. Complex, comparative questions are welcome.",
    },
    {
      n: "02",
      title: "Gather across languages",
      body: "An AI agent autonomously searches the languages actually spoken by the people the story is about — not just English.",
    },
    {
      n: "03",
      title: "See every viewpoint",
      body: "Results cluster by perspective, not by source. See the shape of the debate and trace every claim back to its original speaker.",
    },
  ];

  return (
    <section className="py-24" style={{ borderTop: "1px solid var(--border)" }}>
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-14">
          <p
            className="font-sans-ui mb-3 text-xs font-semibold uppercase tracking-widest"
            style={{ color: "var(--accent)" }}
          >
            How it works
          </p>
          <h2 className="text-4xl leading-tight">A different kind of search.</h2>
        </div>
        <div className="grid gap-12 sm:grid-cols-3">
          {steps.map((step) => (
            <div key={step.n} className="flex flex-col gap-5">
              <span
                className="font-sans-ui text-5xl font-light tabular-nums"
                style={{ color: "var(--border-strong)" }}
              >
                {step.n}
              </span>
              <div>
                <h3 className="mb-2 text-xl font-medium">{step.title}</h3>
                <p className="font-sans-ui text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                  {step.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="py-12" style={{ borderTop: "1px solid var(--border)" }}>
      <div className="mx-auto max-w-6xl px-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium text-sm">Aletheia</p>
          <p className="font-sans-ui mt-0.5 text-xs" style={{ color: "var(--muted)" }}>
            A small attempt against a large enclosure.
          </p>
        </div>
        <div className="font-sans-ui flex gap-5 text-xs" style={{ color: "var(--muted)" }}>
          <a
            href="https://github.com/xinjiann/aletheia"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:opacity-60 transition-opacity"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function HomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState<Category>("All");
  const [searchError, setSearchError] = useState<string | null>(null);

  async function handleSearch(question: string) {
    if (loading) return;
    setLoading(true);
    setSearchError(null);
    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      router.push(`/q/${data.id}`);
    } catch (e) {
      setSearchError("Could not reach the server. Is the backend running?");
      setLoading(false);
    }
  }

  const topics =
    activeCategory === "All" ? TOPICS : TOPICS.filter((t) => t.category === activeCategory);

  return (
    <>
      <SiteHeader />
      <main>
        {/* ── Hero ── */}
        <section className="flex min-h-[calc(100vh-52px)] flex-col items-center justify-center px-6 py-20">
          <div
            className="w-full max-w-2xl"
            style={{ animation: "fade-in-up 0.55s ease both" }}
          >
            <p
              className="font-sans-ui mb-7 text-center text-xs font-medium uppercase tracking-widest"
              style={{ color: "var(--subtle)" }}
            >
              ἀλήθεια &nbsp;·&nbsp; un-hiddenness
            </p>
            <h1 className="mb-8 text-center text-5xl leading-[1.18] sm:text-6xl">
              What is the world saying —{" "}
              <em style={{ color: "var(--accent)", fontStyle: "italic" }}>in every language?</em>
            </h1>
            <SearchForm onSubmit={handleSearch} loading={loading} />
            {searchError && (
              <p className="font-sans-ui mt-3 text-center text-xs" style={{ color: "#c44" }}>
                {searchError}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => handleSearch(ex)}
                  disabled={loading}
                  className="font-sans-ui rounded-full px-3 py-1.5 text-xs transition-all duration-150 hover:opacity-70 disabled:opacity-30"
                  style={{
                    background: "var(--surface)",
                    color: "var(--muted)",
                    border: "1px solid var(--border)",
                  }}
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ── Explore topics ── */}
        <section className="py-24" style={{ borderTop: "1px solid var(--border)" }}>
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p
                  className="font-sans-ui mb-2 text-xs font-semibold uppercase tracking-widest"
                  style={{ color: "var(--accent)" }}
                >
                  Explore
                </p>
                <h2 className="text-4xl leading-tight">Ready-made lenses.</h2>
              </div>
              <CategoryFilter active={activeCategory} onChange={setActiveCategory} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {topics.map((topic) => (
                <TopicCard key={topic.id} topic={topic} onSelect={handleSearch} />
              ))}
            </div>
          </div>
        </section>

        <HowItWorks />
      </main>
      <SiteFooter />
    </>
  );
}
