import type { Metadata } from "next";
import { Suspense } from "react";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Créer un compte",
  description:
    "Inscrivez-vous gratuitement sur Michevox et créez votre boutique en ligne. 5 % de commission uniquement sur vos ventes.",
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          Chargement…
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
