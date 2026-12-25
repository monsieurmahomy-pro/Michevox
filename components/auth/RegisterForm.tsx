"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, User, ArrowRight, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import BrandLogo from "@/components/brand/BrandLogo";
import HoneypotField from "@/components/ui/honeypot-field";

export default function RegisterForm() {
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("invite") ?? "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [inviteOwner, setInviteOwner] = useState<string | null>(null);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!inviteToken) return;
    void fetch(
      `/api/team/invite/preview?token=${encodeURIComponent(inviteToken)}`
    )
      .then((r) => r.json())
      .then(
        (d: {
          email?: string;
          name?: string | null;
          ownerName?: string;
          error?: string;
        }) => {
          if (d.error) return;
          if (d.email) setEmail(d.email);
          if (d.name) setName(d.name);
          if (d.ownerName) setInviteOwner(d.ownerName);
        }
      )
      .catch(() => undefined);
  }, [inviteToken]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères");
      return;
    }
    if (!acceptTerms) {
      setError("Veuillez accepter les conditions d'utilisation");
      return;
    }

    setLoading(true);
    try {
      const form = e.currentTarget as HTMLFormElement;
      const companyUrl = String(new FormData(form).get("company_url") ?? "");
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          acceptTerms: true,
          company_url: companyUrl,
          ...(inviteToken ? { inviteToken } : {}),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Inscription impossible");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary/5 via-background to-primary/5">
      <div className="absolute top-20 right-1/4 w-72 h-72 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />

      <div className="w-full max-w-md relative">
        <div className="text-center mb-8">
          <div className="mb-6 flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <h1 className="text-2xl font-bold">
            {inviteToken ? "Rejoindre l'équipe" : "Créer un compte"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {inviteOwner
              ? `Invitation de ${inviteOwner}`
              : inviteToken
                ? "Finalisez votre inscription agent"
                : "Commencez gratuitement — 5 % de commission uniquement sur vos ventes"}
          </p>
        </div>

        <Card>
          <CardContent className="p-6">
            {inviteToken && (
              <div className="mb-4 flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
                <Users className="h-4 w-4 flex-shrink-0" />
                L&apos;email doit correspondre à l&apos;invitation reçue.
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4 relative">
              <HoneypotField />
              {error && (
                <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                  {error}
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Nom complet</label>
                <Input
                  icon={<User className="h-4 w-4" />}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jean Dupont"
                  required
                  minLength={2}
                  autoComplete="name"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Email</label>
                <Input
                  type="email"
                  icon={<Mail className="h-4 w-4" />}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre@email.com"
                  required
                  autoComplete="email"
                  readOnly={Boolean(inviteToken && email)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Mot de passe</label>
                <Input
                  type="password"
                  icon={<Lock className="h-4 w-4" />}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 caractères"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Confirmer</label>
                <Input
                  type="password"
                  icon={<Lock className="h-4 w-4" />}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Répéter le mot de passe"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </div>
              <label className="flex items-start gap-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 rounded border-input"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  required
                />
                <span>
                  J&apos;accepte les{" "}
                  <Link href="/legal/cgu" className="text-primary underline underline-offset-2">
                    conditions d&apos;utilisation
                  </Link>{" "}
                  et la{" "}
                  <Link href="/legal/confidentialite" className="text-primary underline underline-offset-2">
                    politique de confidentialité
                  </Link>
                  .
                </span>
              </label>

              <Button type="submit" loading={loading} className="w-full" size="lg">
                {inviteToken ? "Rejoindre l'équipe" : "Créer mon compte"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground mt-6">
              Déjà un compte ?{" "}
              <Link href="/login" className="text-primary font-medium hover:underline">
                Se connecter
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
