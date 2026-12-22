'use client'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="fr">
      <body>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
          <div className="max-w-lg w-full bg-white shadow-xl rounded-2xl p-8 text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-3">
              Erreur critique
            </h1>
            <p className="text-gray-600 mb-6">
              Une erreur globale a ete detectee. Cliquez pour tenter une
              recuperation.
            </p>
            <button
              onClick={reset}
              className="bg-primary text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-primary-dark transition"
            >
              Recharger l&apos;application
            </button>
            {process.env.NODE_ENV !== 'production' && (
              <p className="mt-4 text-xs text-red-600 break-all">
                {error.message}
              </p>
            )}
          </div>
        </div>
      </body>
    </html>
  )
}
