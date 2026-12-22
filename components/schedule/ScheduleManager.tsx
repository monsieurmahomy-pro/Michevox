'use client'

import { useMemo, useState } from 'react'

type Contact = {
  id: string
  name: string
  phone: string
}

type Schedule = {
  id: string
  title: string
  message: string
  channel: string
  scheduledAt: string
  status: 'scheduled' | 'paused' | 'sent' | 'cancelled' | 'failed'
  contactId: string | null
  contact: Contact | null
  failureReason?: string | null
  attemptCount?: number
  executedAt?: string | null
}

type FormState = {
  title: string
  message: string
  scheduledAt: string
  contactId: string
}

const emptyForm: FormState = {
  title: '',
  message: '',
  scheduledAt: '',
  contactId: '',
}

export default function ScheduleManager({
  initialSchedules,
  contacts,
}: {
  initialSchedules: Schedule[]
  contacts: Contact[]
}) {
  const [schedules, setSchedules] = useState<Schedule[]>(initialSchedules)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return schedules
    return schedules.filter((item) =>
      [
        item.title,
        item.message,
        item.status,
        item.contact?.name ?? '',
        item.contact?.phone ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [query, schedules])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    const isEdit = Boolean(editingId)
    const url = isEdit ? `/api/schedule/${editingId}` : '/api/schedule'
    const method = isEdit ? 'PATCH' : 'POST'

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error ?? 'Operation impossible')
        return
      }

      const next = data.schedule as Schedule
      next.scheduledAt = new Date(next.scheduledAt).toISOString()

      if (isEdit) {
        setSchedules((prev) => prev.map((s) => (s.id === next.id ? next : s)))
      } else {
        setSchedules((prev) =>
          [...prev, next].sort(
            (a, b) =>
              new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
          )
        )
      }

      setEditingId(null)
      setForm(emptyForm)
    } catch {
      setError('Erreur reseau, veuillez reessayer.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function startEdit(item: Schedule) {
    setEditingId(item.id)
    setForm({
      title: item.title,
      message: item.message,
      scheduledAt: toDateTimeLocal(item.scheduledAt),
      contactId: item.contactId ?? '',
    })
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function updateStatus(
    id: string,
    status: 'scheduled' | 'paused' | 'cancelled'
  ) {
    setError('')
    try {
      const response = await fetch(`/api/schedule/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error ?? 'Mise a jour impossible')
        return
      }

      setSchedules((prev) => prev.map((s) => (s.id === id ? data.schedule : s)))
    } catch {
      setError('Erreur reseau, veuillez reessayer.')
    }
  }

  async function removeSchedule(id: string) {
    setError('')
    try {
      const response = await fetch(`/api/schedule/${id}`, { method: 'DELETE' })
      if (!response.ok) {
        const data = await response.json()
        setError(data.error ?? 'Suppression impossible')
        return
      }
      setSchedules((prev) => prev.filter((s) => s.id !== id))
    } catch {
      setError('Erreur reseau, veuillez reessayer.')
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          placeholder="Titre du message"
          required
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
        />
        <input
          type="datetime-local"
          value={form.scheduledAt}
          onChange={(e) => setForm((p) => ({ ...p, scheduledAt: e.target.value }))}
          required
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
        />
        <select
          value={form.contactId}
          onChange={(e) => setForm((p) => ({ ...p, contactId: e.target.value }))}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
        >
          <option value="">Tous les contacts</option>
          {contacts.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {contact.name} - {contact.phone}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-primary text-white px-4 py-2 rounded-lg font-semibold hover:bg-primary-dark transition disabled:opacity-60"
          >
            {editingId ? 'Sauvegarder' : 'Planifier'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition"
            >
              Annuler
            </button>
          )}
        </div>
        <textarea
          value={form.message}
          onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
          placeholder="Votre message WhatsApp..."
          required
          rows={3}
          className="md:col-span-4 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none resize-none"
        />
      </form>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Rechercher dans les messages planifies..."
        className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Titre</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Message</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Contact</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Statut</th>
              <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="py-4 px-4 font-medium text-gray-900">{item.title}</td>
                <td className="py-4 px-4 text-gray-700 max-w-sm truncate">{item.message}</td>
                <td className="py-4 px-4 text-gray-700">
                  {item.contact ? `${item.contact.name} (${item.contact.phone})` : 'Tous'}
                </td>
                <td className="py-4 px-4 text-gray-700">
                  {new Date(item.scheduledAt).toLocaleString('fr-FR')}
                </td>
                <td className="py-4 px-4">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      item.status === 'scheduled'
                        ? 'bg-blue-100 text-blue-700'
                        : item.status === 'paused'
                          ? 'bg-yellow-100 text-yellow-700'
                          : item.status === 'sent'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {item.status}
                  </span>
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-end gap-2 text-sm">
                    <button
                      onClick={() => startEdit(item)}
                      className="text-primary hover:text-primary-dark font-medium"
                    >
                      Modifier
                    </button>
                    {item.status === 'scheduled' ? (
                      <button
                        onClick={() => updateStatus(item.id, 'paused')}
                        className="text-yellow-700 hover:text-yellow-800 font-medium"
                      >
                        Pause
                      </button>
                    ) : (
                      <button
                        onClick={() => updateStatus(item.id, 'scheduled')}
                        className="text-blue-700 hover:text-blue-800 font-medium"
                      >
                        Activer
                      </button>
                    )}
                    {item.status !== 'sent' && (
                      <button
                        onClick={() => updateStatus(item.id, 'cancelled')}
                        className="text-gray-700 hover:text-gray-900 font-medium"
                      >
                        Annuler
                      </button>
                    )}
                    <button
                      onClick={() => removeSchedule(item.id)}
                      className="text-red-600 hover:text-red-700 font-medium"
                    >
                      Supprimer
                    </button>
                  </div>
                  {item.status === 'failed' && item.failureReason && (
                    <p className="text-xs text-red-600 mt-2 text-right">
                      Echec: {item.failureReason}
                    </p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function toDateTimeLocal(dateISO: string) {
  const date = new Date(dateISO)
  const pad = (n: number) => `${n}`.padStart(2, '0')
  const yyyy = date.getFullYear()
  const mm = pad(date.getMonth() + 1)
  const dd = pad(date.getDate())
  const hh = pad(date.getHours())
  const min = pad(date.getMinutes())
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`
}
