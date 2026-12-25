import type { ComponentPropsWithoutRef } from 'react'

type Props = Omit<ComponentPropsWithoutRef<'textarea'>, 'maxLength'> & {
  id: string
  value: string
  limit: number
}

export default function AITextarea({ id, value, limit, ...props }: Props) {
  const excess = value.length - limit
  const counterId = `${id}-counter`

  return (
    <>
      <textarea
        {...props}
        id={id}
        value={value}
        aria-describedby={counterId}
        aria-invalid={excess > 0}
      />
      <div id={counterId} style={{ fontSize:'13px', color: excess > 0 ? '#b91c1c' : '#64748b', marginTop:'4px' }}>
        {value.length.toLocaleString('en-US')} / {limit.toLocaleString('en-US')} characters
        <span role="status" aria-atomic="true" style={{ display:'block' }}>
          {excess > 0 && `Remove ${excess.toLocaleString('en-US')} ${excess === 1 ? 'character' : 'characters'}.`}
        </span>
      </div>
    </>
  )
}
