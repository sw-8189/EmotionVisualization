interface HistoryContextPanelProps {
  poemId: 'shitoucheng' | 'congjunxing'
}

const CONTENT: Record<'shitoucheng' | 'congjunxing', { title: string; era: string; context: string; key: string }> = {
  shitoucheng: {
    title: '《石头城》时代背景',
    era: '中唐 · 盛世余波渐退',
    context: '诗人临江望古都，山水依旧而城郭已空，借古叹今。',
    key: '关键词：兴亡回望、历史余音',
  },
  congjunxing: {
    title: '《从军行》时代背景',
    era: '盛唐 · 边塞气象雄浑',
    context: '将士久战沙场，以家国使命支撑意志，誓言高于生死。',
    key: '关键词：边关誓言、报国担当',
  },
}

export function HistoryContextPanel({ poemId }: HistoryContextPanelProps) {
  const info = CONTENT[poemId]

  return (
    <div className="rounded-lg border border-[#bfd0ca] bg-[#edf3f1] px-3 py-2 shadow-[0_5px_12px_rgba(30,47,43,0.08)]">
      <div className="text-xs font-semibold text-[#37504a]">{info.title}</div>
      <div className="text-xs text-[#617670] mt-1">{info.era}</div>
      <div className="text-xs text-[#37504a] mt-1.5 leading-relaxed">{info.context}</div>
      <div className="text-[11px] text-[#617670] mt-1.5">{info.key}</div>
    </div>
  )
}
