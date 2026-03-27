"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import {
  Search,
  Zap,
  Shield,
  ThumbsUp,
  ThumbsDown,
  Loader2,
  FileText,
  ArrowRight,
  CornerDownLeft,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Source {
  documentId: string;
  documentTitle: string;
  similarity: number;
  isVerified: boolean;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  queryId?: string;
  isStreaming?: boolean;
}

const SUGGESTED_QUESTIONS = [
  "How do I submit an expense report?",
  "What is our PTO policy?",
  "How do I request access to a system?",
  "What is the onboarding process for new hires?",
  "What are our security policies?",
];

export function AISearchChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(async (query: string) => {
    if (!query.trim() || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: query,
    };

    const assistantId = (Date.now() + 1).toString();
    const assistantMsg: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput("");
    setLoading(true);

    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
        signal: abortRef.current.signal,
      });

      if (!res.ok || !res.body) throw new Error("Request failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") break;

          try {
            const event = JSON.parse(data);

            if (event.type === "sources") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, sources: event.sources } : m
                )
              );
            } else if (event.type === "chunk") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + event.text } : m
                )
              );
            } else if (event.type === "done") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, isStreaming: false, queryId: event.queryId }
                    : m
                )
              );
            }
          } catch {
            // Ignore parse errors
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: "Sorry, something went wrong. Please try again.", isStreaming: false }
            : m
        )
      );
    } finally {
      setLoading(false);
    }
  }, [loading]);

  async function sendFeedback(queryId: string, feedback: "up" | "down") {
    await fetch("/api/chat/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryId, feedback }),
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto">
        {isEmpty ? (
          <div className="max-w-2xl mx-auto px-6 py-16 text-center">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Zap className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Ask anything about your knowledge base
            </h2>
            <p className="text-gray-500 mb-8">
              I&apos;ll search through your team&apos;s docs and give you an answer with sources.
              No hallucinations — only what&apos;s in your KB.
            </p>

            <div className="grid grid-cols-1 gap-2 text-left">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="flex items-center justify-between px-4 py-3 rounded-xl border border-gray-100 bg-white hover:border-blue-200 hover:bg-blue-50 transition-all group text-sm text-gray-600 hover:text-blue-700 shadow-sm"
                >
                  <span>{q}</span>
                  <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-blue-400 transition-colors" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto px-6 py-6 space-y-8">
            {messages.map((message) => (
              <div key={message.id}>
                {message.role === "user" ? (
                  <div className="flex justify-end">
                    <div className="bg-blue-600 text-white px-4 py-3 rounded-2xl rounded-tr-sm max-w-[85%] text-sm">
                      {message.content}
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-3">
                    <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white flex-shrink-0 mt-0.5">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      {/* Sources (shown before answer) */}
                      {message.sources && message.sources.length > 0 && (
                        <div className="flex items-center gap-2 mb-3 flex-wrap">
                          <span className="text-xs text-gray-400">Sources:</span>
                          {message.sources.map((source) => (
                            <Link
                              key={source.documentId}
                              href={`/docs/${source.documentId}`}
                              className={cn(
                                "flex items-center gap-1 text-xs px-2 py-1 rounded-full border transition-colors hover:border-blue-300",
                                source.isVerified
                                  ? "bg-green-50 border-green-200 text-green-700"
                                  : "bg-gray-50 border-gray-200 text-gray-600"
                              )}
                            >
                              {source.isVerified && <Shield className="w-3 h-3" />}
                              <FileText className="w-3 h-3" />
                              {source.documentTitle}
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Answer */}
                      <div className={cn("text-gray-800 text-sm leading-relaxed", message.isStreaming && "streaming-cursor")}>
                        {message.content ? (
                          <ReactMarkdown
                            className="prose prose-sm max-w-none"
                            rehypePlugins={[rehypeHighlight]}
                            components={{
                              a: ({ href, children }) => (
                                <Link
                                  href={href?.startsWith("doc:") ? `/docs/${href.slice(4)}` : href || "#"}
                                  className="text-blue-600 hover:underline"
                                  target={href?.startsWith("doc:") ? undefined : "_blank"}
                                >
                                  {children}
                                </Link>
                              ),
                            }}
                          >
                            {message.content}
                          </ReactMarkdown>
                        ) : message.isStreaming ? (
                          <span className="text-gray-400">Searching your knowledge base...</span>
                        ) : null}
                      </div>

                      {/* Feedback */}
                      {!message.isStreaming && message.queryId && (
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
                          <span className="text-xs text-gray-400">Was this helpful?</span>
                          <button
                            onClick={() => sendFeedback(message.queryId!, "up")}
                            className="p-1 rounded hover:bg-green-50 text-gray-400 hover:text-green-600 transition-colors"
                          >
                            <ThumbsUp className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => sendFeedback(message.queryId!, "down")}
                            className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <ThumbsDown className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="border-t border-gray-100 bg-white p-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-end gap-3 bg-gray-50 rounded-2xl border border-gray-200 px-4 py-3 focus-within:border-blue-300 focus-within:bg-white transition-all shadow-sm">
            <Search className="w-5 h-5 text-gray-400 flex-shrink-0 mb-0.5" />
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your knowledge base..."
              rows={1}
              className="flex-1 bg-transparent resize-none outline-none text-gray-900 placeholder:text-gray-400 text-sm leading-relaxed max-h-40"
              style={{ fieldSizing: "content" } as React.CSSProperties}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || loading}
              className="flex-shrink-0 w-8 h-8 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 text-white animate-spin" />
              ) : (
                <CornerDownLeft className="w-4 h-4 text-white" />
              )}
            </button>
          </div>
          <p className="text-xs text-gray-400 text-center mt-2">
            Answers are generated from your knowledge base only · Powered by Claude
          </p>
        </div>
      </div>
    </div>
  );
}
