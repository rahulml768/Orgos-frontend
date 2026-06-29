'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, X } from 'lucide-react'

export interface PromptDialogProps {
  open: boolean
  title: string
  description?: string
  placeholder?: string
  confirmLabel?: string
  cancelLabel?: string
  multiline?: boolean
  required?: boolean
  loading?: boolean
  defaultValue?: string
  onConfirm: (value: string) => void
  onCancel: () => void
}

export function PromptDialog({
  open,
  title,
  description,
  placeholder = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  multiline = false,
  required = false,
  loading = false,
  defaultValue = '',
  onConfirm,
  onCancel,
}: PromptDialogProps) {
  const [value, setValue] = useState(defaultValue)
  const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setValue(defaultValue)
      const t = setTimeout(() => inputRef.current?.focus(), 50)
      return () => clearTimeout(t)
    }
  }, [open, defaultValue])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null

  const canSubmit = !loading && (!required || value.trim().length > 0)

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
      role="presentation"
    >
      <div
        className="w-full max-w-md rounded-[16px] border border-[#E8E8EC] bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,.15)]"
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="prompt-dialog-title"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 id="prompt-dialog-title" className="text-[16px] font-bold text-[#0D0D0D]">
              {title}
            </h3>
            {description && (
              <p className="mt-1 text-[13px] leading-relaxed text-[#72727E]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-[8px] p-1.5 text-[#9CA3AF] transition hover:bg-[#F4F4F5] disabled:opacity-50"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {multiline ? (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={value}
            onChange={e => setValue(e.target.value)}
            placeholder={placeholder}
            rows={4}
            disabled={loading}
            className="mb-5 w-full resize-none rounded-[12px] border border-[#E8E8EC] bg-[#FAFAFA] px-3.5 py-3 text-[14px] text-[#0D0D0D] outline-none transition focus:border-[#0D0D0D] focus:bg-white focus:shadow-[0_0_0_3px_rgba(13,13,13,.06)] disabled:opacity-60"
          />
        ) : (
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="text"
            value={value}
            onChange={e => setValue(e.target.value)}
            placeholder={placeholder}
            disabled={loading}
            onKeyDown={e => {
              if (e.key === 'Enter' && canSubmit) onConfirm(value.trim())
            }}
            className="mb-5 w-full rounded-[12px] border border-[#E8E8EC] bg-[#FAFAFA] px-3.5 py-2.5 text-[14px] text-[#0D0D0D] outline-none transition focus:border-[#0D0D0D] focus:bg-white focus:shadow-[0_0_0_3px_rgba(13,13,13,.06)] disabled:opacity-60"
          />
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-[10px] border border-[#E8E8EC] px-4 py-2 text-[13px] font-semibold text-[#6B7280] transition hover:bg-[#F8F8FA] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(value.trim())}
            disabled={!canSubmit}
            className="flex items-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#262626] disabled:opacity-50"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
