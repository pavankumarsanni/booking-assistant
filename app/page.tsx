"use client";

import { useState, useRef, useEffect, FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Message = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Book a table for 2 at an Italian restaurant tonight",
  "Find me a comedy movie to watch this weekend",
  "Get me basketball game tickets for next week",
  "Book a concert for Saturday night",
];

const CATEGORY_ICONS: Record<string, string> = {
  restaurant: "🍽️",
  movie: "🎬",
  concert: "🎵",
  sports: "🏆",
};

function getCategoryIcon(content: string): string {
  const lower = content.toLowerCase();
  if (lower.includes("restaurant") || lower.includes("table") || lower.includes("dinner") || lower.includes("lunch")) return CATEGORY_ICONS.restaurant;
  if (lower.includes("movie") || lower.includes("film") || lower.includes("cinema") || lower.includes("ticket") && lower.includes("show")) return CATEGORY_ICONS.movie;
  if (lower.includes("concert") || lower.includes("jazz") || lower.includes("music")) return CATEGORY_ICONS.concert;
  if (lower.includes("basketball") || lower.includes("soccer") || lower.includes("hockey") || lower.includes("game") || lower.includes("match")) return CATEGORY_ICONS.sports;
  return "🎫";
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: Message = { role: "user", content: text };
    const history = messages.map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Sorry, I ran into an issue: ${msg}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };

  return (
    <main className="flex flex-col h-screen bg-gradient-to-br from-violet-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3 shadow-sm">
        <div className="w-9 h-9 bg-violet-600 rounded-full flex items-center justify-center text-xl">
          🎫
        </div>
        <div>
          <h1 className="font-semibold text-gray-900 leading-tight">Booking Assistant</h1>
          <p className="text-xs text-gray-500">Restaurants · Movies · Sports & Concerts</p>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-6 text-center pb-10">
            <div className="flex gap-3 text-5xl">
              <span>🍽️</span><span>🎬</span><span>🏆</span><span>🎵</span>
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-gray-800">What would you like to book?</h2>
              <p className="text-gray-500 mt-2 max-w-sm">
                Just tell me what you&apos;re looking for — I&apos;ll search, find options, and book it for you.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg mt-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-left text-sm bg-white border border-gray-200 rounded-xl px-4 py-3 hover:bg-violet-50 hover:border-violet-300 transition-all text-gray-700 shadow-sm"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex items-end gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.role === "assistant" && (
                  <div className="w-7 h-7 bg-violet-600 rounded-full flex items-center justify-center text-sm flex-shrink-0 mb-0.5">
                    {getCategoryIcon(m.content)}
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                    m.role === "user"
                      ? "bg-violet-600 text-white rounded-br-sm"
                      : "bg-white text-gray-800 border border-gray-200 rounded-bl-sm"
                  }`}
                >
                  {m.role === "user" ? (
                    <p className="leading-relaxed">{m.content}</p>
                  ) : (
                    <div className="prose prose-sm max-w-none prose-headings:font-semibold prose-headings:text-gray-900 prose-h1:text-base prose-h2:text-sm prose-h3:text-sm prose-p:leading-relaxed prose-p:text-gray-800 prose-strong:text-gray-900 prose-ul:my-1 prose-li:my-0.5 prose-table:text-xs prose-th:bg-violet-50 prose-th:px-3 prose-th:py-2 prose-th:font-semibold prose-td:px-3 prose-td:py-2 prose-td:border prose-td:border-gray-200 prose-th:border prose-th:border-gray-200">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {m.content}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-end gap-2 justify-start">
                <div className="w-7 h-7 bg-violet-600 rounded-full flex items-center justify-center text-sm flex-shrink-0">
                  🎫
                </div>
                <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                  <div className="flex gap-1.5 items-center h-4">
                    {[0, 150, 300].map((delay) => (
                      <div
                        key={delay}
                        className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                        style={{ animationDelay: `${delay}ms` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t border-gray-200 px-4 py-3">
        <form onSubmit={handleSubmit} className="flex gap-2 max-w-3xl mx-auto">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Book a restaurant, movie, or event..."
            disabled={loading}
            className="flex-1 border border-gray-300 rounded-full px-5 py-2.5 text-sm focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:bg-gray-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="bg-violet-600 text-white rounded-full px-5 py-2.5 text-sm font-medium hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </form>
      </div>
    </main>
  );
}
