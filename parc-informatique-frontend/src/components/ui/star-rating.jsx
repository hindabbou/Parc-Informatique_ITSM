import { useState } from 'react'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

export function StarRating({ value = 0, onChange, readonly = false, size = 'md' }) {
  const [hovered, setHovered] = useState(0)
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-8 w-8' }
  const iconSize = sizes[size] || sizes.md

  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(star => {
        const filled = star <= (readonly ? value : (hovered || value))
        return (
          <button
            key={star}
            type="button"
            disabled={readonly}
            onClick={() => !readonly && onChange?.(star)}
            onMouseEnter={() => !readonly && setHovered(star)}
            onMouseLeave={() => !readonly && setHovered(0)}
            className={cn(
              'transition-colors',
              readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110 transition-transform'
            )}
          >
            <Star
              className={cn(
                iconSize,
                filled ? 'fill-yellow-400 text-yellow-400' : 'fill-none text-muted-foreground'
              )}
            />
          </button>
        )
      })}
    </div>
  )
}

export function StarDisplay({ value, showValue = true, size = 'sm' }) {
  const rounded = Math.round(value * 2) / 2
  return (
    <div className="flex items-center gap-1.5">
      <StarRating value={Math.round(rounded)} readonly size={size} />
      {showValue && (
        <span className="text-sm font-medium text-muted-foreground">
          {rounded > 0 ? rounded.toFixed(1) : '—'}/5
        </span>
      )}
    </div>
  )
}
