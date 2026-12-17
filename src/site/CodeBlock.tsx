import { Check, Copy } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value)
      return
    } catch {
      // Fall through to the legacy copy path.
    }
  }

  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  try {
    document.execCommand('copy')
  } finally {
    document.body.removeChild(textarea)
  }
}

export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  const handleCopy = useCallback(async () => {
    await copyText(value)
    setCopied(true)
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => setCopied(false), 1600)
  }, [value])

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? 'Copied' : label}
        title={copied ? 'Copied!' : label}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-hairline bg-raised text-mist transition-colors hover:border-[#383b4d] hover:text-bone active:bg-canvas"
      >
        {copied ? (
          <Check className="h-4 w-4 text-emerald-300" />
        ) : (
          <Copy className="h-4 w-4" />
        )}
      </button>
      <span role="status" className="sr-only">
        {copied ? 'Copied to clipboard' : ''}
      </span>
    </>
  )
}

export function CodeBlock({
  code,
  filename,
  language = 'tsx',
  flat = false,
  className = '',
}: {
  code: string
  filename?: string
  language?: string
  flat?: boolean
  className?: string
}) {
  return (
    <div
      className={`min-w-0 max-w-full overflow-hidden ${
        flat ? '' : 'rounded-xl border border-hairline bg-panel'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-[#f07178]/70" />
            <span className="h-2 w-2 rounded-[2px] bg-[#ffcb6b]/70" />
            <span className="h-2 w-2 rounded-[2px] bg-[#c3e88d]/70" />
          </span>
          {filename && (
            <span className="truncate font-mono text-[11px] text-faint">{filename}</span>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-faint sm:inline">
            {language}
          </span>
          <CopyButton value={code} />
        </div>
      </div>
      <pre className="overflow-auto p-4 font-mono text-xs leading-[1.7] text-[#d6d3e3]">
        <code>{code}</code>
      </pre>
    </div>
  )
}
