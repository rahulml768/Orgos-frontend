'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Loader2, Save } from 'lucide-react'
import { authApi } from '@/lib/api/auth.api'
import { useAuthStore } from '@/stores/auth.store'
import { inputClass } from '@/components/features/company/CompanyProfileFields'
import { AvatarCropModal } from '@/components/ui/AvatarCropModal'
import { UserAvatar, userInitials } from '@/components/ui/UserAvatar'

function apiErrorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { message?: string } } })?.response?.data
  if (data?.message) return data.message
  return fallback
}

function digits(value: string): string {
  return (value || '').replace(/\D/g, '')
}

function roleLabel(role?: string | null, fullAccess?: boolean): string {
  if (fullAccess) return 'Workspace admin'
  if (!role) return 'Member'
  return role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

const labelCls = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.5px] text-[var(--orgos-text-secondary)]'

export function AccountSettings() {
  const { accessToken, userProfile, setUserProfile, activeWorkspace, workspaceAccess } = useAuthStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const storedPhone = digits((userProfile?.phone_number as string) || '')
  const [firstName, setFirstName] = useState(userProfile?.first_name ?? '')
  const [lastName, setLastName] = useState(userProfile?.last_name ?? '')
  const [phone, setPhone] = useState(storedPhone)
  const [preview, setPreview] = useState<string | null>(userProfile?.avatar_url ?? null)
  const [cropFile, setCropFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [photoSaving, setPhotoSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!userProfile) return
    setFirstName(userProfile.first_name ?? '')
    setLastName(userProfile.last_name ?? '')
    setPhone(digits((userProfile.phone_number as string) || ''))
    if (userProfile.avatar_url) setPreview(userProfile.avatar_url)
  }, [userProfile])

  const initials = userInitials(firstName, lastName, userProfile?.email)
  const dirty =
    firstName.trim() !== (userProfile?.first_name ?? '') ||
    lastName.trim() !== (userProfile?.last_name ?? '') ||
    digits(phone) !== storedPhone

  const pickFile = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose a photo (JPG, PNG, or WebP).')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('That photo is too large. Keep it under 8 MB.')
      return
    }
    setError('')
    setCropFile(file)
  }

  const savePhoto = async (dataUrl: string) => {
    if (!accessToken) return
    setPhotoSaving(true)
    setError('')
    try {
      const updated = await authApi.sync(accessToken, { avatar_url: dataUrl })
      const next = { ...updated, avatar_url: updated.avatar_url || dataUrl }
      setUserProfile(next)
      setPreview(next.avatar_url ?? null)
      setCropFile(null)
      if (!updated.avatar_url) {
        setError('Photo is on this device for now. Restart the API after the avatar migration to keep it.')
      }
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not save that photo. Try a smaller image.'))
    } finally {
      setPhotoSaving(false)
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!accessToken || !dirty) return
    if (!firstName.trim()) {
      setError('First name is required.')
      return
    }
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      const updated = await authApi.sync(accessToken, {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone_number: digits(phone),
      })
      setUserProfile(updated)
      setFirstName(updated.first_name ?? firstName.trim())
      setLastName(updated.last_name ?? lastName.trim())
      setPhone(digits((updated.phone_number as string) || phone))
      setSaved(true)
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not save your profile.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="max-w-[760px] overflow-hidden rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] shadow-soft">
      <div className="flex flex-col gap-5 border-b border-[var(--orgos-border)] bg-[var(--orgos-surface-subtle)] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={photoSaving}
          className="group mx-auto shrink-0 text-center sm:mx-0"
        >
          <UserAvatar
            src={preview}
            initials={initials}
            size={88}
            className="ring-2 ring-[var(--orgos-accent)]/25"
          />
          <span className="mt-2 block text-[11.5px] font-medium text-[var(--orgos-accent)] group-hover:underline">
            {photoSaving ? 'Saving…' : 'Click to change photo'}
          </span>
        </button>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="truncate font-heading text-[26px] leading-tight text-[var(--orgos-text)]">
            {`${firstName} ${lastName}`.trim() || userProfile?.email || 'You'}
          </p>
          <p className="mt-1 truncate text-[13px] text-[var(--orgos-text-secondary)]">{userProfile?.email}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
            <span className="rounded-full bg-[var(--orgos-accent-soft)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--orgos-accent)]">
              {roleLabel(workspaceAccess?.role, workspaceAccess?.is_full_access)}
            </span>
            {activeWorkspace?.name && (
              <span className="rounded-full border border-[var(--orgos-border)] bg-[var(--orgos-surface)] px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--orgos-text-secondary)]">
                {activeWorkspace.name}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 px-5 py-5 sm:grid-cols-2 sm:px-6">
        <label className="block">
          <span className={labelCls}>First name</span>
          <input
            value={firstName}
            onChange={e => { setFirstName(e.target.value); setSaved(false) }}
            className={inputClass}
            autoComplete="given-name"
          />
        </label>
        <label className="block">
          <span className={labelCls}>Last name</span>
          <input
            value={lastName}
            onChange={e => { setLastName(e.target.value); setSaved(false) }}
            className={inputClass}
            autoComplete="family-name"
          />
        </label>
        <label className="block">
          <span className={labelCls}>Phone</span>
          <input
            value={phone}
            onChange={e => { setPhone(e.target.value); setSaved(false) }}
            className={inputClass}
            inputMode="tel"
            autoComplete="tel"
            placeholder="WhatsApp number Alex uses"
          />
        </label>
        <label className="block">
          <span className={labelCls}>Email address</span>
          <input
            value={userProfile?.email ?? ''}
            readOnly
            className={`${inputClass} cursor-not-allowed bg-[var(--orgos-surface-subtle)] text-[var(--orgos-text-muted)]`}
          />
        </label>
        <label className="block">
          <span className={labelCls}>Workspace</span>
          <input
            value={activeWorkspace?.name ?? '—'}
            readOnly
            className={`${inputClass} cursor-not-allowed bg-[var(--orgos-surface-subtle)] text-[var(--orgos-text-muted)]`}
          />
        </label>
        <label className="block">
          <span className={labelCls}>Role</span>
          <input
            value={roleLabel(workspaceAccess?.role, workspaceAccess?.is_full_access)}
            readOnly
            className={`${inputClass} cursor-not-allowed bg-[var(--orgos-surface-subtle)] text-[var(--orgos-text-muted)]`}
          />
        </label>
      </div>

      <div className="px-5 pb-5 sm:px-6">
        {error && <p className="mb-3 text-sm text-red-500">{error}</p>}
        {saved && (
          <div className="mb-3 flex items-center gap-2 text-sm text-green-700">
            <Check size={15} /> Saved
          </div>
        )}
        <button
          type="submit"
          disabled={saving || !accessToken || !dirty}
          className="flex h-10 items-center gap-2 rounded-xl bg-[var(--orgos-text)] px-4 text-[13px] font-semibold text-[var(--orgos-surface)] disabled:opacity-50"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Save changes
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={e => {
          pickFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      {cropFile && (
        <AvatarCropModal
          file={cropFile}
          onCancel={() => setCropFile(null)}
          onApply={savePhoto}
        />
      )}
    </form>
  )
}
