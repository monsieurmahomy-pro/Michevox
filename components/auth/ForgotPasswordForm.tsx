"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import HoneypotField from "@/components/ui/honeypot-field";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [devUrl, setDevUrl] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setDevUrl("");
    setLoading(true);
    try {
      const form = e.currentTarget as HTMLFormElement;
      const companyUrl = String(new FormData(form).get("company_url") ?? "");
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, company_url: companyUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error ?? "Erreur");
        return;
      }
      setMsg(data.message);
      if (data.devResetUrl) setDevUrl(data.devResetUrl);
    } catch {
      setMsg("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary/5 via-background to-primary/5">
      <div className="w-full max-w-md">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la connexion
        </Link>
        <h1 className="text-2xl font-bold mb-1">Mot de passe oublié</h1>
        <p className="text-muted-foreground text-sm mb-6">
          Entrez votre email pour recevoir un lien de réinitialisation.
        </p>
        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4 relative">
              <HoneypotField />
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Email</label>
                <Input
                  type="email"
                  icon={<Mail className="h-4 w-4" />}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" loading={loading} className="w-full">
                Envoyer le lien
              </Button>
            </form>
            {msg && (
              <p className="text-sm mt-4 p-3 rounded-lg bg-muted">{msg}</p>
            )}
            {devUrl && (
              <p className="text-xs mt-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 break-all">
                <strong>Mode dev :</strong>{" "}
                <a href={devUrl} className="text-primary underline">
                  {devUrl}
                </a>
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
