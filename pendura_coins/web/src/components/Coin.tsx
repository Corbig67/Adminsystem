/** Coin glyph: a minted disc with a reeded edge and a blade-cut centre. */
export function Coin({ className }: { className?: string }) {
  return (
    <svg className={'coin' + (className ? ' ' + className : '')} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" className="coin-edge" />
      <circle cx="12" cy="12" r="7.4" className="coin-face" />
      <path d="M9.2 8.2h4.6a2.6 2.6 0 0 1 0 5.2H11v2.6H9.2z" className="coin-mark" />
    </svg>
  )
}
