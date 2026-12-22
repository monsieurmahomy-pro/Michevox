"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Send,
  Paperclip,
  Smile,
  Phone,
  MoreVertical,
  Loader2,
  MessageCircle,
  FileText,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { MessageStatus } from "@/components/messages/MessageStatus";
import { cn } from "@/lib/utils";
import { readApiError } from "@/lib/api-client";
import { normalizePhoneDigits } from "@/lib/phone";
import type { ConversationSummary } from "@/components/messages/types";
import MessageToolsBar from "@/components/messages/MessageToolsBar";

type ConfigStatus =
  | { ready: true; source: string }
  | { ready: false; reason: string };

type ThreadMessage = {
  id: string;
  direction: string;
  messageType: string;
  body: string;
  mediaUrl: string | null;
  mediaMimeType: string | null;
  status: string;
  createdAt: string;
};

type Props = {
  contact: ConversationSummary | null;
  shopId: string | null;
  onRefreshConversations: () => void;
};

export default function MessageComposer({
  contact,
  shopId,
  onRefreshConversations,
}: Props) {
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [configStatus, setConfigStatus] = useState<ConfigStatus | null>(null);
  const [callOpen, setCallOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const qs = shopId ? `?shopId=${encodeURIComponent(shopId)}` : "";
    void fetch(`/api/messages/config${qs}`, { credentials: "include" })
      .then((r) => r.json())
      .then((data: ConfigStatus) => setConfigStatus(data))
      .catch(() => setConfigStatus(null));
  }, [shopId]);

  const loadMessages = useCallback(async (contactId: string) => {
    setLoadingThread(true);
    try {
      const res = await fetch(
        `/api/messages?contactId=${encodeURIComponent(contactId)}`,
        { credentials: "include" }
      );
      if (!res.ok) {
        setMessages([]);
        return;
      }
      const data = (await res.json()) as { messages?: ThreadMessage[] };
      setMessages(data.messages ?? []);
    } finally {
      setLoadingThread(false);
    }
  }, []);

  useEffect(() => {
    if (!contact?.id) {
      setMessages([]);
      return;
    }
    void loadMessages(contact.id);
    void fetch("/api/messages/mark-read", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contactId: contact.id }),
    }).then(() => onRefreshConversations());
  }, [contact?.id, loadMessages, onRefreshConversations]);

  useEffect(() => {
    if (!contact?.id) return;
    const id = window.setInterval(() => {
      void loadMessages(contact.id);
    }, 6000);
    return () => window.clearInterval(id);
  }, [contact?.id, loadMessages]);

  const sendPayload = async (payload: {
    messageType: "text" | "image" | "document" | "audio";
    body?: string;
    mediaUrl?: string;
    filename?: string;
  }) => {
    if (!contact?.id) return;
    if (configStatus && !configStatus.ready) {
      setSendError(configStatus.reason);
      return;
    }

    setSending(true);
    setSendError(null);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactId: contact.id,
          shopId: shopId || contact.shopId || null,
          ...payload,
        }),
      });
      if (!res.ok) {
        setSendError(await readApiError(res, "Envoi impossible"));
        await loadMessages(contact.id);
        return;
      }
      setText("");
      await loadMessages(contact.id);
      onRefreshConversations();
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : "Connexion au serveur impossible"
      );
    } finally {
      setSending(false);
    }
  };

  const handleSend = () => {
    const body = text.trim();
    if (!body || sending) return;
    void sendPayload({ messageType: "text", body });
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !contact) return;

    const isImage = file.type.startsWith("image/");
    const isAudio = file.type.startsWith("audio/");
    const messageType = isImage ? "image" : isAudio ? "audio" : "document";
    if (!isImage && !isAudio && file.size > 15 * 1024 * 1024) {
      setSendError("Document trop volumineux (max 15 Mo)");
      return;
    }

    setUploading(true);
    setSendError(null);
    try {
      const form = new FormData();
      form.append("files", file);
      form.append("folder", "michevox/messages");
      const up = await fetch("/api/uploads/images", {
        method: "POST",
        credentials: "include",
        body: form,
      });
      const upData = (await up.json()) as { urls?: string[]; error?: string };
      if (!up.ok || !upData.urls?.[0]) {
        setSendError(upData.error ?? "Échec de l’upload");
        return;
      }
      await sendPayload({
        messageType,
        body: text.trim() || undefined,
        mediaUrl: upData.urls[0],
        filename: file.name,
      });
    } finally {
      setUploading(false);
    }
  };

  const waDigits = contact ? normalizePhoneDigits(contact.phone) : "";
  const waMeUrl = waDigits ? `https://wa.me/${waDigits}` : "";
  const telHref = contact?.phone
    ? contact.phone.startsWith("tel:")
      ? contact.phone
      : `tel:${contact.phone.replace(/\s/g, "")}`
    : "";

  if (!contact) {
    return (
      <Card className="h-full min-h-[320px] flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
        <MessageCircle className="h-12 w-12 mb-3 opacity-40" />
        <p className="text-sm font-medium text-foreground">
          Sélectionnez une conversation
        </p>
        <p className="text-sm mt-1 max-w-sm">
          Choisissez un contact à gauche pour afficher l’historique WhatsApp et
          envoyer des messages.
        </p>
      </Card>
    );
  }

  return (
    <>
      <Card className="h-full flex flex-col min-h-[320px]">
        <CardHeader className="pb-3 border-b">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar name={contact.name} />
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">{contact.name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {contact.phone}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                title="Appel ou WhatsApp"
                onClick={() => setCallOpen(true)}
              >
                <Phone className="h-4 w-4" />
              </Button>
              <Button type="button" variant="ghost" size="icon-sm" disabled>
                <MoreVertical className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <MessageToolsBar
          contactId={contact.id}
          shopId={shopId}
          onInsertText={(t) => setText((prev) => (prev ? `${prev} ${t}` : t))}
          onTemplateSent={() => {
            void loadMessages(contact.id);
            onRefreshConversations();
          }}
        />

        <CardContent className="flex-1 p-4 space-y-3 overflow-y-auto bg-muted/30 min-h-[280px]">
          {loadingThread && messages.length === 0 && (
            <div className="flex justify-center py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}
          {messages.map((msg) => {
            const isSent = msg.direction === "outbound";
            const time = new Date(msg.createdAt).toLocaleTimeString("fr-FR", {
              hour: "2-digit",
              minute: "2-digit",
            });
            const isImage =
              msg.messageType === "image" ||
              (msg.mediaUrl && msg.mediaMimeType?.startsWith("image/"));
            const isAudio =
              msg.messageType === "audio" ||
              (msg.mediaUrl && msg.mediaMimeType?.startsWith("audio/"));
            return (
              <div
                key={msg.id}
                className={cn("flex", isSent ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm",
                    isSent
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-card border rounded-bl-md"
                  )}
                >
                  {msg.mediaUrl && isImage && (
                    <a
                      href={msg.mediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block mb-2"
                    >
                      <img
                        src={msg.mediaUrl}
                        alt=""
                        className="rounded-lg max-h-48 object-cover"
                      />
                    </a>
                  )}
                  {msg.mediaUrl && isAudio && (
                    <div className="mb-2">
                      <audio
                        controls
                        preload="metadata"
                        src={msg.mediaUrl}
                        className="max-w-full h-9"
                      />
                    </div>
                  )}
                  {msg.mediaUrl && !isImage && !isAudio && (
                    <a
                      href={msg.mediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "flex items-center gap-2 mb-2 underline",
                        isSent ? "text-primary-foreground" : "text-primary"
                      )}
                    >
                      <FileText className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{msg.body}</span>
                    </a>
                  )}
                  {msg.body?.trim() &&
                    !(
                      msg.mediaUrl &&
                      (isImage || isAudio) &&
                      (msg.body === "[Image]" || msg.body === "[Audio]")
                    ) &&
                    (!msg.mediaUrl || msg.messageType === "text" || isImage || isAudio) && (
                    <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                  )}
                  <p
                    className={cn(
                      "text-[10px] mt-1 flex items-center justify-end gap-1",
                      isSent
                        ? "text-primary-foreground/70"
                        : "text-muted-foreground"
                    )}
                  >
                    {isSent && (
                      <MessageStatus
                        status={msg.status}
                        className={
                          msg.status === "read"
                            ? "text-sky-300"
                            : "text-primary-foreground/80"
                        }
                      />
                    )}
                    <span>{time}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </CardContent>

        {configStatus && !configStatus.ready && (
          <p className="px-4 py-2 text-sm text-amber-700 bg-amber-50 border-t border-amber-200">
            {configStatus.reason}
          </p>
        )}
        {sendError && (
          <p className="px-4 text-sm text-destructive -mt-1">{sendError}</p>
        )}

        <div className="p-3 border-t">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
            className="hidden"
            onChange={(e) => void handleFilePick(e)}
          />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              disabled={sending || uploading}
              title="Image ou document"
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Paperclip className="h-5 w-5" />
              )}
            </Button>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Écrire un message…"
              className="flex-1 h-10 bg-muted rounded-full px-4 text-sm outline-none focus:ring-2 focus:ring-ring"
              disabled={sending || uploading}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              disabled
              title="Bientôt disponible"
            >
              <Smile className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              size="icon"
              className="rounded-full h-10 w-10"
              onClick={() => void handleSend()}
              disabled={sending || uploading || !text.trim()}
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </Card>

      <Modal
        open={callOpen}
        onClose={() => setCallOpen(false)}
        title="Appeler ou ouvrir WhatsApp"
        description="Choisissez comment joindre ce numéro."
        size="sm"
      >
        <div className="flex flex-col gap-3">
          {waMeUrl && (
            <a
              href={waMeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-xl bg-[#25D366] text-white font-medium py-3 px-4 hover:opacity-95 transition-opacity"
            >
              Ouvrir dans WhatsApp
            </a>
          )}
          {telHref && (
            <a
              href={telHref}
              className="inline-flex items-center justify-center rounded-xl border bg-card font-medium py-3 px-4 hover:bg-muted transition-colors"
            >
              Appel téléphonique
            </a>
          )}
          <Button type="button" variant="ghost" onClick={() => setCallOpen(false)}>
            Fermer
          </Button>
        </div>
      </Modal>
    </>
  );
}
