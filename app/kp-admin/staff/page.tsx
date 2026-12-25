"use client";

import { useEffect, useState } from "react";
import KpAdminLayout from "@/components/admin/KpAdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Shield } from "lucide-react";
import {
  PLATFORM_ADMIN_PERMISSIONS,
  PLATFORM_ADMIN_PERMISSION_LABELS,
  type PlatformAdminPermission,
} from "@/lib/platform-admin";

type StaffRow = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  adminPermissions: string | null;
  isSuperAdmin: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

export default function KpAdminStaffPage() {
  const [rows, setRows] = useState<StaffRow[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullAccess, setFullAccess] = useState(false);
  const [permissions, setPermissions] = useState<PlatformAdminPermission[]>(["overview", "shops"]);
  const [saving, setSaving] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFullAccess, setEditFullAccess] = useState(false);
  const [editPermissions, setEditPermissions] = useState<PlatformAdminPermission[]>([]);

  async function load() {
    const res = await fetch("/api/admin/staff", { credentials: "include" });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error ?? "Accès refusé");
      return;
    }
    setError("");
    setRows(d.staff ?? []);
    setCurrentUserId(d.currentUserId ?? "");
    setIsSuperAdmin(Boolean(d.currentIsSuperAdmin));
  }

  useEffect(() => {
    void load();
  }, []);

  function togglePerm(key: PlatformAdminPermission) {
    setPermissions((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  }

  async function createStaff(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        password,
        fullAccess,
        permissions: fullAccess ? [] : permissions,
      }),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(d.error ?? "Création impossible");
      return;
    }
    setName("");
    setEmail("");
    setPassword("");
    setSuccess("Compte administrateur créé. La personne peut se connecter avec cet email.");
    void load();
  }

  async function patchStaff(id: string, body: Record<string, unknown>) {
    setError("");
    const res = await fetch(`/api/admin/staff/${id}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error ?? "Mise à jour impossible");
      return false;
    }
    await load();
    return true;
  }

  return (
    <KpAdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="h-7 w-7 text-primary" />
            Équipe d&apos;administration
          </h1>
          <p className="text-muted-foreground mt-1">
            Créez des comptes pour vous aider, avec uniquement les menus dont ils ont besoin.
          </p>
        </div>

        {error && <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">{error}</p>}
        {success && <p className="text-sm text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 p-3 rounded-lg">{success}</p>}

        {isSuperAdmin && <Card>
          <CardHeader>
            <CardTitle className="text-base">Nouveau collaborateur</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void createStaff(e)} className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <Input placeholder="Nom" value={name} onChange={(e) => setName(e.target.value)} required />
                <Input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Input
                  type="password"
                  placeholder="Mot de passe (8 car. min)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={fullAccess}
                  onChange={(e) => setFullAccess(e.target.checked)}
                />
                Accès complet (super-administrateur)
              </label>
              {!fullAccess && (
                <div className="grid sm:grid-cols-2 gap-2">
                  {PLATFORM_ADMIN_PERMISSIONS.map((key) => (
                    <label key={key} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={permissions.includes(key)}
                        onChange={() => togglePerm(key)}
                      />
                      {PLATFORM_ADMIN_PERMISSION_LABELS[key]}
                    </label>
                  ))}
                </div>
              )}
              <Button type="submit" loading={saving}>
                Créer le compte
              </Button>
            </form>
          </CardContent>
        </Card>
        }

        <div className="space-y-3">
          {rows.map((s) => (
            <Card key={s.id}>
              <CardContent className="p-4 flex flex-wrap justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {s.name}{" "}
                    {s.id === currentUserId && (
                      <span className="text-xs text-muted-foreground">(vous)</span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">{s.email}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {s.isSuperAdmin
                      ? "Accès complet"
                      : (s.adminPermissions || "overview")
                          .split(",")
                          .map((p) => PLATFORM_ADMIN_PERMISSION_LABELS[p as PlatformAdminPermission] ?? p)
                          .join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={s.isActive ? "success" : "secondary"}>
                    {s.isActive ? "Actif" : "Désactivé"}
                  </Badge>
                  {isSuperAdmin && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingId(editingId === s.id ? null : s.id);
                        setEditFullAccess(s.isSuperAdmin);
                        setEditPermissions(
                          s.isSuperAdmin
                            ? [...PLATFORM_ADMIN_PERMISSIONS]
                            : ((s.adminPermissions || "overview")
                                .split(",")
                                .filter(Boolean) as PlatformAdminPermission[])
                        );
                      }}
                    >
                      Droits
                    </Button>
                  )}
                  {isSuperAdmin && s.id !== currentUserId && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void patchStaff(s.id, { isActive: !s.isActive })}
                    >
                      {s.isActive ? "Désactiver" : "Réactiver"}
                    </Button>
                  )}
                </div>
                {editingId === s.id && isSuperAdmin && (
                  <div className="w-full border-t pt-3 space-y-3">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={editFullAccess}
                        onChange={(e) => setEditFullAccess(e.target.checked)}
                      />
                      Accès complet
                    </label>
                    {!editFullAccess && (
                      <div className="grid sm:grid-cols-2 gap-2">
                        {PLATFORM_ADMIN_PERMISSIONS.map((key) => (
                          <label key={key} className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={editPermissions.includes(key)}
                              onChange={() =>
                                setEditPermissions((prev) =>
                                  prev.includes(key)
                                    ? prev.filter((p) => p !== key)
                                    : [...prev, key]
                                )
                              }
                            />
                            {PLATFORM_ADMIN_PERMISSION_LABELS[key]}
                          </label>
                        ))}
                      </div>
                    )}
                    <Button
                      size="sm"
                      onClick={() => {
                        void patchStaff(s.id, {
                          fullAccess: editFullAccess,
                          permissions: editFullAccess ? [] : editPermissions,
                        }).then((ok) => {
                          if (ok) setEditingId(null);
                        });
                      }}
                    >
                      Enregistrer les droits
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </KpAdminLayout>
  );
}
