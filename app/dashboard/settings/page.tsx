import Link from "next/link";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, User, Bell, Shield, Palette, Percent } from "lucide-react";
import { getPlatformCommissionPercent, PLATFORM_ACCESS_MESSAGE } from "@/lib/platform";

export default function SettingsPage() {
  const commissionPct = getPlatformCommissionPercent();

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Paramètres</h1>
          <p className="text-muted-foreground mt-1">
            Configurez votre compte et vos préférences
          </p>
        </div>

        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-6 flex items-start gap-4">
            <div className="p-3 rounded-xl bg-primary/10">
              <Percent className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Accès plateforme & commission</h3>
              <p className="text-sm text-muted-foreground mt-1">{PLATFORM_ACCESS_MESSAGE}</p>
              <p className="text-sm mt-2">
                Commission actuelle :{" "}
                <span className="font-semibold text-foreground">{commissionPct}%</span> par
                vente (aucun abonnement mensuel).
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link href="/dashboard/account">
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardContent className="p-6 flex items-start gap-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Profil & compte</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Nom, téléphone et mot de passe
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/dashboard/settings/notifications">
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardContent className="p-6 flex items-start gap-4">
                <div className="p-3 rounded-xl bg-blue-500/10">
                  <Bell className="h-6 w-6 text-blue-500" />
                </div>
                <div>
                  <h3 className="font-semibold">Notifications</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Historique et alertes
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <CardContent className="p-6 flex items-start gap-4">
              <div className="p-3 rounded-xl bg-purple-500/10">
                <Shield className="h-6 w-6 text-purple-500" />
              </div>
              <div>
                <h3 className="font-semibold">Sécurité</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Authentification à deux facteurs, sessions actives
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <CardContent className="p-6 flex items-start gap-4">
              <div className="p-3 rounded-xl bg-orange-500/10">
                <Palette className="h-6 w-6 text-orange-500" />
              </div>
              <div>
                <h3 className="font-semibold">Apparence</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Thème, langue et préférences d'affichage
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
