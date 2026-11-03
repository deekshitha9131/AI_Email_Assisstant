import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { listSentEmails } from "@/api/sent";
import { ApiError } from "@/api/client";
import EmailBodyRenderer from "@/components/email/EmailBodyRenderer";
import type { SentEmail } from "@/types";

function Sent() {
  const [messages, setMessages] = useState<SentEmail[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [pageTokens, setPageTokens] = useState<string[]>([]);
  const [expandedMessageId, setExpandedMessageId] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  const loadMessages = useCallback(async (pageToken?: string) => {
    setStatus("loading");
    setError(null);
    try {
      const result = await listSentEmails({ page_token: pageToken, page_size: 25 });
      setMessages(result.items);
      setNextPageToken(result.next_page_token ?? null);
      setStatus("success");
    } catch (reason) {
      setStatus("error");
      setError(
        reason instanceof ApiError && reason.status === 401
          ? "Your session expired. Please sign in again."
          : "Unable to load sent mail. Please try again.",
      );
    }
  }, []);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  function goToNextPage() {
    if (!nextPageToken) return;
    setPageTokens((current) => [...current, nextPageToken]);
    void loadMessages(nextPageToken);
  }

  function goToPreviousPage() {
    const previousToken = pageTokens.at(-2);
    setPageTokens((current) => current.slice(0, -1));
    void loadMessages(previousToken);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container py-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link to="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">Back to Dashboard</Link>
          <h1 className="text-2xl font-bold text-gray-900">Sent</h1>
          <Link to="/compose" className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white">Compose</Link>
        </div>

        {status === "loading" && <p className="py-12 text-center text-gray-600">Loading sent mail...</p>}
        {status === "error" && (
          <div className="mb-6 border-l-4 border-red-400 bg-red-50 p-4">
            <p className="text-red-700">{error}</p>
            <button type="button" onClick={() => void loadMessages(pageTokens.at(-1))} className="mt-2 rounded-md bg-red-100 px-3 py-2 text-red-800">Retry</button>
          </div>
        )}
        {status === "success" && messages.length === 0 && (
          <p className="py-12 text-center text-gray-600">No sent messages yet.</p>
        )}
        {status === "success" && messages.length > 0 && (
          <>
            <div className="space-y-3">
              {messages.map((message) => {
                const isExpanded = expandedMessageId === message.gmail_message_id;
                const detailsId = `sent-message-${message.gmail_message_id}`;

                return (
                  <article key={message.gmail_message_id} className="rounded-lg bg-white shadow-sm">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={detailsId}
                      onClick={() => setExpandedMessageId(isExpanded ? null : message.gmail_message_id)}
                      className="flex w-full items-start justify-between gap-4 p-5 text-left hover:bg-gray-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-gray-900">To {message.recipients.join(", ") || "(No recipient)"}</span>
                        <span className="block truncate text-sm text-gray-700">{message.subject || "(No subject)"}</span>
                        <span className="mt-1 block truncate text-sm text-gray-500">{message.snippet || "(No preview)"}</span>
                      </span>
                      <time className="shrink-0 text-xs text-gray-400" dateTime={message.sent_at}>{new Date(message.sent_at).toLocaleString()}</time>
                    </button>
                    {isExpanded && (
                      <div id={detailsId} className="border-t border-gray-100 px-5 py-4">
                        <dl className="mb-4 grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
                          <dt className="font-medium text-gray-500">From</dt>
                          <dd className="break-all text-gray-900">{message.sender}</dd>
                          {message.cc.length > 0 && (
                            <>
                              <dt className="font-medium text-gray-500">Cc</dt>
                              <dd className="break-all text-gray-900">{message.cc.join(", ")}</dd>
                            </>
                          )}
                        </dl>
                        <EmailBodyRenderer
                          bodyHtml={message.body_html}
                          bodyText={message.body_text}
                          fallback="(No message content)"
                        />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
            <div className="mt-6 flex items-center justify-between">
              <button type="button" onClick={goToPreviousPage} disabled={pageTokens.length === 0} className="rounded-md bg-gray-100 px-3 py-2 text-sm text-gray-700 disabled:opacity-50">Previous</button>
              <span className="text-sm text-gray-500">Sent mail</span>
              <button type="button" onClick={goToNextPage} disabled={!nextPageToken} className="rounded-md bg-gray-100 px-3 py-2 text-sm text-gray-700 disabled:opacity-50">Next</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Sent;
