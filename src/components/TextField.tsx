import { useId, useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from '@/components/ui/input'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
}

export function TextField({ label, error, id, required, type, ...props }: Props) {
  const auto = useId()
  const fid = id ?? auto
  const eid = `${fid}-error`
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'
  return (
    <div className="space-y-1.5">
      <label htmlFor={fid} className="block text-sm text-text">
        {label}
        {required && <span aria-hidden="true" className="text-danger"> *</span>}
      </label>
      <div className="relative">
        <Input
          id={fid}
          type={isPassword && show ? 'text' : type}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error ? eid : undefined}
          className={isPassword ? 'pr-11' : undefined}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted"
          >
            {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        )}
      </div>
      {error && (
        <p id={eid} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
