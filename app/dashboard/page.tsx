"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import { useState, useEffect, useCallback } from "react";

/* ── Types ── */
interface Project {
  projectId: string;
  name: string;
  url: string;
  payoutEmail: string;
  createdAt: string;
}

interface MockTx {
  id: string;
  date: string;
  customer: string;
  amount: string;
  status: "succeeded" | "pending" | "failed";
  projectId: string;
}

/* ── Mock transactions for demo ── */
function getMockTransactions(projectId: string): MockTx[] {
  return [
    {
      id: "pi_3Qx1a2B3c4D5e6F7",
      date: "2026-03-05 14:32",
      customer: "alice@example.com",
      amount: "$5.00",
      status: "succeeded",
      projectId,
    },
    {
      id: "pi_8Gh9i0J1k2L3m4N5",
      date: "2026-03-05 16:07",
      customer: "bob@startup.io",
      amount: "$5.00",
      status: "succeeded",
      projectId,
    },
    {
      id: "pi_6Op7q8R9s0T1u2V3",
      date: "2026-03-06 09:15",
      customer: "carol@dev.com",
      amount: "$5.00",
      status: "pending",
      projectId,
    },
  ];
}

/* ── Status badge ── */
function StatusBadge({ status }: { status: MockTx["status"] }) {
  const colors = {
    succeeded: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
    pending: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
    failed: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400",
  };
  return (
    <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${colors[status]}`}>
      {status}
    </span>
  );
}

export default function Dashboard() {
  const { data: session, status } = useSession();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [payoutEmail, setPayoutEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [justCreated, setJustCreated] = useState<Project | null>(null);

  // Copied state
  const [copied, setCopied] = useState(false);

  // Fetch existing projects
  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects);
      }
    } catch (e) {
      console.error("Failed to fetch projects:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) fetchProjects();
  }, [session, fetchProjects]);

  // Create project
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url, payoutEmail }),
      });
      if (res.ok) {
        const data = await res.json();
        setJustCreated(data.project);
        setProjects((prev) => [...prev, data.project]);
        setName("");
        setUrl("");
        setPayoutEmail("");
      }
    } catch (e) {
      console.error("Failed to create project:", e);
    } finally {
      setSubmitting(false);
    }
  };

  const copySnippet = (projectId: string) => {
    const snippet = `<script src="https://vibepay.vercel.app/vibepay.js"></script>
<script>
  VibePay.checkout({ amount: 5, projectId: "${projectId}", email: "you@example.com" });
</script>`;
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getSnippet = (projectId: string) =>
    `<script src="https://vibepay.vercel.app/vibepay.js"></script>\n<script>\n  VibePay.checkout({ amount: 5, projectId: "${projectId}", email: "you@example.com" });\n</script>`;

  /* ── Not logged in ── */
  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="animate-pulse text-zinc-400 text-lg">Loading…</div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-indigo-50 via-white to-purple-50 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-700 p-10 shadow-xl max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold mx-auto mb-6">
            VP
          </div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-2">
            VibePay Dashboard
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-8">
            Sign in with GitHub to manage your projects, get your SDK snippet, and track payments.
          </p>
          <button
            onClick={() => signIn("github")}
            className="w-full py-3.5 px-6 rounded-xl bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 font-semibold text-base transition-all hover:bg-zinc-800 dark:hover:bg-zinc-200 flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            Sign in with GitHub
          </button>
        </div>
      </div>
    );
  }

  /* ── Logged in ── */
  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
      {/* ── Header ── */}
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-linear-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
              VP
            </div>
            <div>
              <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 leading-tight">
                VibePay Dashboard
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Manage projects & track revenue
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {session.user?.image && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={session.user.image}
                  alt=""
                  className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700"
                />
              )}
              <span className="text-sm text-zinc-600 dark:text-zinc-300 hidden sm:inline">
                {session.user?.name}
              </span>
            </div>
            <button
              onClick={() => signOut()}
              className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        {/* ── Create Project ── */}
        <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-700 p-8 shadow-sm">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mb-1">
            🚀 Register a New Project
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
            Add your project to get a unique SDK snippet for collecting payments.
          </p>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                Project Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Awesome Tool"
                className="w-full px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                Project URL
              </label>
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://myapp.com"
                className="w-full px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                Payout Email
              </label>
              <input
                type="email"
                required
                value={payoutEmail}
                onChange={(e) => setPayoutEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 transition-all"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-lg bg-linear-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
              >
                {submitting ? "Creating…" : "Create Project & Get SDK Code"}
              </button>
            </div>
          </form>
        </section>

        {/* ── SDK Snippet (shown after creation) ── */}
        {justCreated && (
          <section className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-8">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                  ✅ Project Created: {justCreated.name}
                </h2>
                <p className="text-sm text-emerald-600 dark:text-emerald-400">
                  Your project ID is <code className="font-mono bg-emerald-100 dark:bg-emerald-900 px-1.5 py-0.5 rounded text-xs">{justCreated.projectId}</code>
                </p>
              </div>
              <button
                onClick={() => copySnippet(justCreated.projectId)}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
              >
                {copied ? "✓ Copied!" : "Copy Snippet"}
              </button>
            </div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
              Add this 1-line SDK to your site:
            </p>
            <pre className="bg-zinc-900 dark:bg-zinc-950 text-emerald-400 p-4 rounded-xl text-xs leading-relaxed overflow-x-auto">
              <code>{getSnippet(justCreated.projectId)}</code>
            </pre>
          </section>
        )}

        {/* ── Projects List ── */}
        {projects.length > 0 && (
          <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-700 p-8 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mb-4">
              📦 Your Projects
            </h2>
            <div className="space-y-4">
              {projects.map((project) => (
                <div
                  key={project.projectId}
                  className="flex items-center justify-between p-4 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50"
                >
                  <div>
                    <p className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                      {project.name}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      <code className="font-mono">{project.projectId}</code> • {project.url}
                    </p>
                  </div>
                  <button
                    onClick={() => copySnippet(project.projectId)}
                    className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    {copied ? "Copied!" : "Copy SDK"}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Transactions Table ── */}
        <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-700 p-8 shadow-sm">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mb-1">
            💰 Recent Transactions
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
            {projects.length > 0
              ? `Showing payments for ${projects[0].name}`
              : "Create a project above to see transactions"}
          </p>

          {loading ? (
            <div className="text-center py-8 text-zinc-400">Loading…</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-700">
                    <th className="text-left py-3 px-4 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Payment ID
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {getMockTransactions(
                    projects[0]?.projectId ?? "vp_demo_project"
                  ).map((tx) => (
                    <tr
                      key={tx.id}
                      className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                        {tx.id}
                      </td>
                      <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400">
                        {tx.date}
                      </td>
                      <td className="py-3 px-4 text-zinc-900 dark:text-zinc-100">
                        {tx.customer}
                      </td>
                      <td className="py-3 px-4 font-semibold text-zinc-900 dark:text-zinc-100">
                        {tx.amount}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={tx.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-zinc-200 dark:border-zinc-700">
                    <td colSpan={3} className="py-3 px-4 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">
                      Total Revenue
                    </td>
                    <td className="py-3 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                      $15.00
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>

        {/* ── Quick Stats ── */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6 text-center shadow-sm">
            <p className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">3</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Total Payments</p>
          </div>
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6 text-center shadow-sm">
            <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">$15.00</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Total Revenue</p>
          </div>
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6 text-center shadow-sm">
            <p className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{projects.length}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Active Projects</p>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="max-w-5xl mx-auto px-6 py-8 mt-4 border-t border-zinc-200 dark:border-zinc-800">
        <p className="text-center text-xs text-zinc-400">
          VibePay Developer Dashboard • Payments powered by Stripe
        </p>
      </footer>
    </div>
  );
}
