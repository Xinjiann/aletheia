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
      <main className="mx-auto max-w-2xl px-6 py-32 text-center">
        <p>Query not found.</p>
      </main>
    );
  }
  return <StreamView queryId={id} question={data.question} />;
}
