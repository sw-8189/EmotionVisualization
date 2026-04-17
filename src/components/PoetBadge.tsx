interface PoetBadgeProps {
  author: string
  size?: number
  imageSrc?: string | null
  className?: string
}

export function PoetBadge({ author, size = 48, imageSrc = null, className = '' }: PoetBadgeProps) {
  const displayName = author.length > 2 ? author.slice(0, 2) : author
  const fontSize = size * 0.35

  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize,
        fontWeight: 'bold',
        color: '#2d3c39',
        background: 'linear-gradient(135deg, #e7f5f1, #d4e8e0)',
        border: '2px solid #b8cdc6',
        flexShrink: 0,
        overflow: 'hidden',
      }}
      title={author}
    >
      {imageSrc ? (
        <img
          src={imageSrc}
          alt={author}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      ) : (
        displayName
      )}
    </div>
  )
}
