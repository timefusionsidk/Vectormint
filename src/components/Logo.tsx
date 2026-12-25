export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="13" />
      <path d="M20 10h8v10h9v7h-9v7q0 4 8 2v7q-16 4-16-9v-7h-7v-7h7z" />
    </svg>
  )
}
