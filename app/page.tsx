"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { jsPDF } from "jspdf";
import Script from "next/script";

/* ── tiny markdown → styled-text parser (bold, italic, headers, lists, code) ── */
interface TextSegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
}

function parseInline(line: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const regex = /(\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(line)) !== null) {
    if (m.index > last) segments.push({ text: line.slice(last, m.index) });
    if (m[2]) segments.push({ text: m[2], bold: true, italic: true });
    else if (m[3]) segments.push({ text: m[3], bold: true });
    else if (m[4]) segments.push({ text: m[4], italic: true });
    else if (m[5]) segments.push({ text: m[5], code: true });
    last = m.index + m[0].length;
  }
  if (last < line.length) segments.push({ text: line.slice(last) });
  return segments;
}

function renderMarkdownToPdf(markdown: string): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 20;
  const maxW = pageW - margin * 2;
  let y = 25;

  const ensureSpace = (need: number) => {
    if (y + need > doc.internal.pageSize.getHeight() - 20) {
      doc.addPage();
      y = 25;
    }
  };

  const lines = markdown.split("\n");

  for (const raw of lines) {
    const line = raw.replace(/\r$/, "");

    // heading
    const hMatch = line.match(/^(#{1,3})\s+(.*)/);
    if (hMatch) {
      const level = hMatch[1].length;
      const sizes = [22, 18, 15];
      const size = sizes[level - 1] ?? 14;
      ensureSpace(size * 0.6);
      doc.setFontSize(size);
      doc.setFont("helvetica", "bold");
      doc.text(hMatch[2], margin, y);
      y += size * 0.55 + 4;
      continue;
    }

    // horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      ensureSpace(6);
      doc.setDrawColor(200);
      doc.setLineWidth(0.3);
      doc.line(margin, y, pageW - margin, y);
      y += 6;
      continue;
    }

    // empty line
    if (line.trim() === "") {
      y += 5;
      continue;
    }

    // bullet list
    const bulletMatch = line.match(/^(\s*)[-*]\s+(.*)/);
    const indent = bulletMatch ? (bulletMatch[1].length / 2) * 6 + 4 : 0;

    const content = bulletMatch ? bulletMatch[2] : line;
    const segments = parseInline(content);

    doc.setFontSize(11);
    let x = margin + indent;

    if (bulletMatch) {
      ensureSpace(6);
      doc.setFont("helvetica", "normal");
      doc.text("•", x - 3, y);
    }

    for (const seg of segments) {
      if (seg.code) {
        doc.setFont("courier", "normal");
        doc.setTextColor(80, 80, 80);
      } else {
        const style = seg.bold && seg.italic ? "bolditalic" : seg.bold ? "bold" : seg.italic ? "italic" : "normal";
        doc.setFont("helvetica", style);
        doc.setTextColor(30, 30, 30);
      }

      // word-wrap long text
      const splitLines = doc.splitTextToSize(seg.text, maxW - indent);
      for (let i = 0; i < splitLines.length; i++) {
        ensureSpace(6);
        doc.text(splitLines[i], x, y);
        if (i < splitLines.length - 1) {
          y += 5.5;
          x = margin + indent;
        } else {
          x += doc.getTextWidth(splitLines[i]);
        }
      }
    }
    y += 6;
  }

  return doc;
}

/* ── markdown preview (HTML) ── */
function markdownToHtml(md: string): string {
  return md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/^### (.+)$/gm, '<h3 class="text-lg font-semibold mt-4 mb-1">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-xl font-semibold mt-5 mb-1">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold mt-6 mb-2">$1</h1>')
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, '<code class="bg-zinc-100 dark:bg-zinc-800 px-1 rounded text-sm font-mono">$1</code>')
    .replace(/^[-*] (.+)$/gm, '<li class="ml-4 list-disc">$1</li>')
    .replace(/^---$/gm, '<hr class="my-4 border-zinc-300 dark:border-zinc-700"/>')
    .replace(/\n/g, "<br/>");
}

/* ── sample markdown ── */
const SAMPLE = `# My Document

## Introduction

This is a **markdown to PDF** converter. Type your content here and download it as a beautifully formatted PDF.

### Features

- **Bold text** and *italic text* support
- Bullet lists with proper formatting
- Multiple heading levels
- Word wrapping for long paragraphs
- Multi-page support for long documents

---

## Getting Started

Just type your markdown in the editor on the left. You'll see a live preview on the right.

When you're ready, click **Pay $5 & Download PDF** to get your formatted document.

### Tips

- Use \`#\` for headings
- Use \`**bold**\` for bold text
- Use \`*italic*\` for italics
- Use \`-\` or \`*\` for bullet lists
`;

declare global {
  interface Window {
    VibePay: {
      checkout: (opts: {
        amount: number;
        projectId: string;
        email: string;
      }) => Promise<{ success: boolean; paymentIntent?: unknown; error?: string }>;
    };
  }
}

/* ── Floating VibePay badge ── */
function VibePayBadge({ visible }: { visible: boolean }) {
  const [dismissed, setDismissed] = useState(false);
  if (!visible || dismissed) return null;
  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-zinc-900 dark:bg-zinc-800 text-zinc-300 dark:text-zinc-400 pl-3.5 pr-2 py-2 rounded-full shadow-lg border border-zinc-700 dark:border-zinc-600 animate-in fade-in slide-in-from-bottom-4 transition-all hover:bg-zinc-800 dark:hover:bg-zinc-700 group">
      <a
        href="https://vibepay.vercel.app"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1.5 text-xs font-medium hover:text-white transition-colors"
      >
        <span>⚡</span>
        <span>Powered by <span className="text-indigo-400 font-semibold">VibePay</span></span>
      </a>
      <button
        onClick={() => setDismissed(true)}
        className="ml-1 text-zinc-500 hover:text-zinc-300 transition-colors text-sm leading-none p-0.5 rounded-full hover:bg-zinc-700"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}

export default function Home() {
  const [markdown, setMarkdown] = useState(SAMPLE);
  const [paid, setPaid] = useState(false);
  const [paying, setPaying] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Check if already paid (session persistence)
  useEffect(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem("md2pdf_paid") === "yes") {
      setPaid(true);
    }
  }, []);

  const handlePay = useCallback(async () => {
    if (!sdkReady || !window.VibePay) {
      alert("Payment SDK is still loading. Please wait a moment.");
      return;
    }
    setPaying(true);
    try {
      const result = await window.VibePay.checkout({
        amount: 5,
        projectId: "md2pdf_converter",
        email: "customer@md2pdf.app",
      });
      if (result.success) {
        setPaid(true);
        sessionStorage.setItem("md2pdf_paid", "yes");
      }
    } catch (err) {
      console.error("Payment failed:", err);
    } finally {
      setPaying(false);
    }
  }, [sdkReady]);

  const handleDownload = useCallback(() => {
    const doc = renderMarkdownToPdf(markdown);
    doc.save("document.pdf");
    setDownloaded(true);
  }, [markdown]);

  const wordCount = markdown.trim().split(/\s+/).filter(Boolean).length;

  return (
    <>
      <Script
        src="/vibepay.js"
        strategy="afterInteractive"
        onLoad={() => setSdkReady(true)}
      />
      <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
        {/* ── Header ── */}
        <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-linear-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                MD
              </div>
              <div>
                <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 leading-tight">
                  Markdown → PDF
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Convert instantly • Download forever
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {paid && (
                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-3 py-1 rounded-full">
                  ✓ Unlocked
                </span>
              )}
              <span className="text-xs text-zinc-400">{wordCount} words</span>
            </div>
          </div>
        </header>

        {/* ── Main ── */}
        <main className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Editor */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  ✏️ Markdown Editor
                </label>
                <button
                  onClick={() => setMarkdown("")}
                  className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
                >
                  Clear
                </button>
              </div>
              <textarea
                ref={textareaRef}
                value={markdown}
                onChange={(e) => setMarkdown(e.target.value)}
                className="flex-1 min-h-125 p-5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-mono text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 transition-all shadow-sm"
                placeholder="Type your markdown here…"
                spellCheck={false}
              />
            </div>

            {/* Preview */}
            <div className="flex flex-col">
              <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                👁️ Live Preview
              </label>
              <div
                className="flex-1 min-h-125 p-5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 overflow-auto shadow-sm prose prose-zinc dark:prose-invert max-w-none text-sm leading-relaxed"
                dangerouslySetInnerHTML={{ __html: markdownToHtml(markdown) }}
              />
            </div>
          </div>

          {/* ── CTA Section ── */}
          <div className="max-w-lg mx-auto text-center">
            {!paid ? (
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-700 p-8 shadow-lg">
                <div className="text-4xl mb-3">📄</div>
                <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mb-2">
                  Download your PDF
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
                  One-time payment. No subscription. Unlimited conversions this session.
                </p>
                <div className="flex items-center justify-center gap-2 mb-6">
                  <span className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">$5</span>
                  <span className="text-sm text-zinc-400">USD</span>
                </div>
                <button
                  onClick={handlePay}
                  disabled={paying || !sdkReady}
                  className="w-full py-3.5 px-6 rounded-xl bg-linear-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-base transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg active:scale-[0.98]"
                >
                  {paying
                    ? "Processing…"
                    : !sdkReady
                      ? "Loading payment…"
                      : "Pay $5 & Unlock Download"}
                </button>
                <p className="text-xs text-zinc-400 mt-3">
                  Powered by <span className="font-semibold text-indigo-500">VibePay</span> • Secure Stripe checkout
                </p>
              </div>
            ) : (
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-emerald-200 dark:border-emerald-800 p-8 shadow-lg">
                <div className="text-4xl mb-3">{downloaded ? "🎉" : "✅"}</div>
                <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mb-2">
                  {downloaded ? "PDF Downloaded!" : "Payment Successful!"}
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
                  {downloaded
                    ? "Edit your markdown and download again — unlimited this session."
                    : "Click below to generate and download your PDF."}
                </p>
                <button
                  onClick={handleDownload}
                  className="w-full py-3.5 px-6 rounded-xl bg-linear-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-semibold text-base transition-all shadow-md hover:shadow-lg active:scale-[0.98]"
                >
                  ⬇️ Download PDF
                </button>
              </div>
            )}
          </div>
        </main>

        {/* ── Footer ── */}
        <footer className="max-w-7xl mx-auto px-6 py-8 mt-8 border-t border-zinc-200 dark:border-zinc-800">
          <p className="text-center text-xs text-zinc-400">
            Markdown → PDF Converter • Built with Next.js + jsPDF • Payments by VibePay
          </p>
        </footer>
      </div>

      {/* ── Floating VibePay badge (appears after payment) ── */}
      <VibePayBadge visible={paid} />
    </>
  );
}
