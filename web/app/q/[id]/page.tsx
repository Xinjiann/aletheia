import StreamView from "@/components/StreamView";

const API_BASE = process.env.API_BASE ?? "http://localhost:8000";

async function fetchQuery(id: string) {
  const resp = await fetch(`${API_BASE}/query/${id}`, { cache: "no-store" });
  if (!resp.ok) return null;
  return resp.json() as Promise<{ id: string; question: string; status: string }>;
}

export default async function QueryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await fetchQuery(id);

  if (!data) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <p className="font-sans-ui mb-3 text-xs uppercase tracking-widest" style={{ color: "var(--muted)" }}>
          404
        </p>
        <p className="mb-6 text-2xl">Query not found.</p>
        <a
          href="/"
          className="font-sans-ui text-sm transition-opacity hover:opacity-60"
          style={{ color: "var(--accent)" }}
        >
          ← Back to Aletheia
        </a>
      </main>
    );
  }

  return <StreamView queryId={id} question={data.question} />;
}
