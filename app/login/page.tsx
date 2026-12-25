import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from '@/components/auth/LoginForm'

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à votre espace vendeur Michevox.",
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-light via-white to-primary-light flex items-center justify-center p-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  )
}

