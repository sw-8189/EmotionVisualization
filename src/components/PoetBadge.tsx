interface PoetBadgeProps {
  author: string
  size?: number
}

export function PoetBadge({ author, size = 48 }: PoetBadgeProps) {
  const displayName = author.length > 2 ? author.slice(0, 2) : author
  const fontSize = size * 0.35

  return (
    <div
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
      }}
      title={author}
    >
      {displayName}
    </div>
  )
}
