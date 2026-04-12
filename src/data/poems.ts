import { PoemData } from '../types/poem'

export const poems: PoemData[] = [
  {
    id: 'shitoucheng',
    title: '石头城',
    author: '刘禹锡',
    dynasty: '唐',
    lines: [
      {
        id: 'stc-1',
        text: '山围故国周遭在，',
        complex: { a: 1, b: 1 },
        studentSummary: '山还在，故国却成往事，这一句把现实和回忆同时拉进画面。',
        emotionLabel: '回望',
        sceneLabel: '山围故国',
        pointLabel: '第一句',
        realTokens: ['山'],
        realLabel: 'a₁ = 1',
        realExplanation:
          '物象真实宏大：山体环绕四周，可见可测，是稳定在场的现实结构。山"周遭在"——不曾离去，不曾衰减，构成诗中最坚实的实部支撑。',
        imagTokens: ['故国'],
        imagLabel: 'b₁ = +1i',
        imagExplanation:
          '虚部来源于历史想象：故国已覆灭，仅存在于诗人记忆与历史叙事之中。"故"字是核心虚算子——它将"国"这一实体推入了不可见的想象维度。',
        synthesis: 'Z₁ = 1 + 1i',
        semanticSummary:
          '自然载体（山）与历史投影（故国）等量叠加，形成"物在而国不在"的时空张力。',
        teachingNarration:
          '先看现实层，这一句的实词是"山"，取值 a = 1，代表可见、可测的物理在场。再看精神层，虚词是"故国"，取值 b = 1i，代表已逝的历史记忆。因此本句复数为 Z₁ = 1 + 1i，现实与历史之间完美平衡，幅角恰好为 45°。',
      },
      {
        id: 'stc-2',
        text: '潮打空城寂寞回。',
        complex: { a: 0.5, b: -0.8 },
        studentSummary: '潮水还在拍城，但城已经空了，情绪明显向下沉落。',
        emotionLabel: '沉落',
        sceneLabel: '潮打空城',
        pointLabel: '第二句',
        realTokens: ['潮'],
        realLabel: 'a₂ = 0.5',
        realExplanation:
          '物象真实但已衰减：潮水声势可闻可见，是现实的物理力量。但在"空城"语境笼罩下，这种力量因孤寂而减半——潮打的不是繁华都市，而是一片废墟。',
        imagTokens: ['寂寞', '空'],
        imagLabel: 'b₂ = −0.8i',
        imagExplanation:
          '虚部来自情绪对照与缺失感："空"是繁华缺席后的负在场，"寂寞"是历史对比引发的强烈情感落差。故取负虚部——这是一种痛苦的回忆，向下拉拽情感。',
        synthesis: 'Z₂ = 0.5 − 0.8i',
        semanticSummary:
          '现实力量尚存，但历史对照下情绪急剧下沉，落入第四象限，形成全诗最深的情感低谷。',
        teachingNarration:
          '先看现实层，实词是"潮"，取值 a = 0.5，潮水存在但力度减半。再看精神层，虚词是"寂寞/空"，取值 b = −0.8i，对比昔日繁华后的强烈缺失感，故为负值。本句复数 Z₂ = 0.5 − 0.8i，落在第四象限——现实尚存，历史悲情向下拖拽。',
      },
      {
        id: 'stc-3',
        text: '淮水东边旧时月，',
        complex: { a: 1, b: 0.9 },
        studentSummary: '眼前是淮水与月色，心里却在追想旧时繁华，情绪开始回升。',
        emotionLabel: '回升',
        sceneLabel: '旧时之月',
        pointLabel: '第三句',
        realTokens: ['淮水'],
        realLabel: 'a₃ = 1',
        realExplanation:
          '物象真实宏大：淮水奔流千年，月色亘古不变，构成强实部支撑。这是诗中第二次出现"满值"实部，自然之恒常对应着历史之厚重。',
        imagTokens: ['旧时'],
        imagLabel: 'b₃ = +0.9i',
        imagExplanation:
          '虚部来自历史滤镜："旧时"并非月本体，而是附着于月之上的时代记忆——孙吴政权的兴亡、金陵的盛衰皆在其中。与月亮本身几乎等量的历史记忆。',
        synthesis: 'Z₃ = 1 + 0.9i',
        semanticSummary:
          '自然恒常与人文记忆几乎等量并置，情感从低谷回升，为最终乘积的意境升华蓄力。',
        teachingNarration:
          '先看现实层，实词是"淮水"，取值 a = 1，实部再次满强。再看精神层，虚词是"旧时"，取值 b = 0.9i，几乎与月本体等量的历史滤镜。本句复数 Z₃ = 1 + 0.9i，第三句是后续乘积运算的关键输入。',
      },
      {
        id: 'stc-4',
        text: '夜半还过女墙来。',
        complex: { a: 0.3, b: 0.95 },
        studentSummary: '月光仍会越过城墙，历史感再次变强，整首诗收成一声长叹。',
        emotionLabel: '回环',
        sceneLabel: '月过女墙',
        pointLabel: '第四句',
        realTokens: ['女墙'],
        realLabel: 'a₄ = 0.3',
        realExplanation:
          '物象真实但已极度微弱：女墙虽在，却已是残垣断壁，现实在场感显著衰退。"夜半"更强化了这种模糊与残破感。',
        imagTokens: ['还过'],
        imagLabel: 'b₄ = +0.95i',
        imagExplanation:
          '虚部来自历史循环感："还过"意味着历史在不停重演——月亮年年经过，而故国已不在。高位虚部暗示历史记忆的强烈在场，几乎要溢出现实框架。',
        synthesis: 'Z₄ = 0.3 + 0.95i',
        semanticSummary:
          '现实进一步退场，历史循环感趋近主导，幅角升至 72.5°，为乘积高潮的第二象限跃迁做最后准备。',
        teachingNarration:
          '先看现实层，实词是"女墙"，取值 a = 0.3，现实感已显著衰弱。再看精神层，虚词是"还过"，取值 b = 0.95i，历史循环的强烈意味居主导。本句复数 Z₄ = 0.3 + 0.95i，实部四句中最低，虚部四句中最高——历史已接管叙事。',
      },
    ],
    product: { a: -0.555, b: 1.22 },
    productFormula:
      'Z₃ × Z₄ = (1 + 0.9i)(0.3 + 0.95i)\n= (0.3 − 0.855) + (0.95 + 0.27)i\n= −0.555 + 1.22i',
    productNarration:
      '将"旧时月"（Z₃）与"还过女墙"（Z₄）相乘——记忆叠加记忆，历史催化历史。实部翻转为负（−0.555），表示现实在历史重压下出现"负在场"；虚部跃升至 1.22i，表示历史情感强度被极度放大，超越真实界限。',
    productConclusion:
      '记忆吞噬现实——历史的幽灵比现实的残骸更加真实。',
  },
  {
    id: 'congjunxing',
    title: '从军行七首·其四',
    author: '王昌龄',
    dynasty: '唐',
    lines: [
      {
        id: 'cjx-1',
        text: '青海长云暗雪山，',
        complex: { a: 1, b: 0.6 },
        studentSummary: '边塞景象辽阔而压抑，情绪从低位出发，先蓄力。',
        emotionLabel: '蓄势',
        sceneLabel: '长云暗雪山',
        pointLabel: '第一句',
        realTokens: ['青海', '雪山'],
        realLabel: 'a₁ = 1',
        realExplanation:
          '物象真实宏大：青海湖、长云、雪山皆是广阔可见的地理实体，边塞场景在场感满强，实部取最高值 1。',
        imagTokens: ['暗'],
        imagLabel: 'b₁ = +0.6i',
        imagExplanation:
          '虚部来自气氛与心境投射："暗"不仅是物理光线的描述，更是战事阴影、死亡气息的投射。这种气氛是看不见却可以感知的精神张力。',
        synthesis: 'Z₁ = 1 + 0.6i',
        semanticSummary:
          '现实主导下，精神紧张感开始萌发，幅角为 31°，实景压倒意志但阴影已然成形。',
        teachingNarration:
          '先看现实层，实词是"青海/雪山"，取值 a = 1，地理实体广阔在场。再看精神层，虚词是"暗"，取值 b = 0.6i，战事阴影投射为精神压迫感。本句复数 Z₁ = 1 + 0.6i，幅角 31°，现实压倒精神，但战意已悄然涌动。',
      },
      {
        id: 'cjx-2',
        text: '孤城遥望玉门关。',
        complex: { a: 0.9, b: 0.7 },
        studentSummary: '遥望让距离变成牵引力，情绪继续抬升。',
        emotionLabel: '抬升',
        sceneLabel: '孤城遥望',
        pointLabel: '第二句',
        realTokens: ['孤城', '玉门关'],
        realLabel: 'a₂ = 0.9',
        realExplanation:
          '物象真实可见：孤城与玉门关都是边防军事坐标，可见可守。实部仅略降于第一句，表明实景依然清晰但距离的遥远感使在场感稍减。',
        imagTokens: ['遥望'],
        imagLabel: 'b₂ = +0.7i',
        imagExplanation:
          '虚部来自距离感的心理转换："遥望"将空间距离转化为心理拉力——城池遥远，玉门关更远，那是通向使命的还是无归之路？这种张力拉高了虚部。',
        synthesis: 'Z₂ = 0.9 + 0.7i',
        semanticSummary:
          '实部轻降至 0.9，虚部升至 0.7，精神维度开始抬头，幅角从 31° 升至 37°。',
        teachingNarration:
          '先看现实层，实词是"孤城/玉门关"，取值 a = 0.9，边塞坐标清晰但略有距离感。再看精神层，虚词是"遥望"，取值 b = 0.7i，空间距离催生出心理张力。本句复数 Z₂ = 0.9 + 0.7i，精神维度稳步上扬。',
      },
      {
        id: 'cjx-3',
        text: '黄沙百战穿金甲，',
        complex: { a: 0.8, b: 1.0 },
        studentSummary: '身经百战让意志变得更硬，情绪曲线明显向上。',
        emotionLabel: '坚毅',
        sceneLabel: '黄沙百战',
        pointLabel: '第三句',
        realTokens: ['黄沙', '金甲'],
        realLabel: 'a₃ = 0.8',
        realExplanation:
          '物象真实但显示磨损：黄沙与金甲都是战场具象，"穿"字揭示了实体正在被消耗——金甲破损，生命磨损，实部因此继续下降至 0.8。',
        imagTokens: ['百战'],
        imagLabel: 'b₃ = +1.0i',
        imagExplanation:
          '虚部来自历史经验的累积：百战不是一次战斗，而是连续战史堆叠的精神烙印——每一战都刻在战士的意志里。这是"荣辱虚数"，使虚部首次超过实部。',
        synthesis: 'Z₃ = 0.8 + 1.0i',
        semanticSummary:
          '精神强度首次超越现实强度，幅角突破 51°，是全诗的意志转折点，也是最终乘积的关键输入。',
        teachingNarration:
          '先看现实层，实词是"黄沙/金甲"，取值 a = 0.8，实体消耗中。再看精神层，虚词是"百战"，取值 b = 1.0i，连续战史的经验累积，精神烈度首次超越现实。本句复数 Z₃ = 0.8 + 1.0i，意志接管开始。',
      },
      {
        id: 'cjx-4',
        text: '不破楼兰终不还。',
        complex: { a: 0.4, b: 1.4 },
        studentSummary: '一句誓言把情绪推到顶点，整条轨迹直冲上方。',
        emotionLabel: '顶点',
        sceneLabel: '终不还',
        pointLabel: '第四句',
        realTokens: ['楼兰'],
        realLabel: 'a₄ = 0.4',
        realExplanation:
          '物象现实趋弱：楼兰是目标，但尚未触达，距离极远；物理现实的可见度已显著降低，实部降至全诗最低 0.4。',
        imagTokens: ['终不还'],
        imagLabel: 'b₄ = +1.4i',
        imagExplanation:
          '虚部来自誓言的语法结构："终不还"是强决心语法，表达了一种超越生死的宣誓。这是信仰级虚部，将精神高度抬到全序列最高值 1.4i。',
        synthesis: 'Z₄ = 0.4 + 1.4i',
        semanticSummary:
          '信念完全接管叙事，幅角升至 74°，实部全诗最低、虚部全诗最高，精神峰值已至。',
        teachingNarration:
          '先看现实层，实词是"楼兰"，取值 a = 0.4，目标遥远未触。再看精神层，虚词是"终不还"，取值 b = 1.4i，誓言结构将虚部拉至峰值。本句复数 Z₄ = 0.4 + 1.4i，意志全面主导，身体甘愿归零。',
      },
    ],
    product: { a: -1.08, b: 1.52 },
    productFormula:
      'Z₃ × Z₄ = (0.8 + 1.0i)(0.4 + 1.4i)\n= (0.32 − 1.40) + (1.12 + 0.40)i\n= −1.08 + 1.52i',
    productNarration:
      '将"百战经验"（Z₃）与"誓死信念"（Z₄）相乘——历史磨砺乘以精神火焰。实部翻转为负（−1.08），精确描述了肉身在磨损与牺牲后的"负存在"；虚部暴涨至 1.52i，信念在乘法放大后已成不可磨灭的永恒精神向量。',
    productConclusion:
      '信念击穿现实——肉身死在实数，灵魂永生于虚数域。',
  },
]

export function getPoemById(id: 'shitoucheng' | 'congjunxing'): PoemData {
  return poems.find(p => p.id === id)!
}

/** Keyed record for easy lookup by PoemMode */
export const poemsMap: Record<'shitoucheng' | 'congjunxing', PoemData> = {
  shitoucheng: poems.find(p => p.id === 'shitoucheng')!,
  congjunxing: poems.find(p => p.id === 'congjunxing')!,
}
