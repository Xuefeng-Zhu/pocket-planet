const rules = [
  [
    'orbit',
    /black holes?|quasar|supernova|galax(y|ies)|cosmos|solar system|interstellar|outer space|nebula|astronom|黑洞|太空|星系|宇宙|星云|行星|天文/i,
  ],
  [
    'jurassic',
    /dinosaurs?|jurassic|cretaceous|fossil|prehistoric|triassic|tyrannosaur|pterosaurs?|恐龙|侏罗纪|白垩纪|远古|化石/i,
  ],
  [
    'reef',
    /marine life|sea life|deep[ -]?sea|underwater|ocean|reef|coral|jellyfish|aquari|submarine|水母|深海|海底|海洋|珊瑚/i,
  ],
  ['neon', /cyber[ -]?punk|neon|sci-?fi|future cit|futuristic|robot|赛博|霓虹|未来城市|机械|机器人/i],
  ['market', /夜市|美食|小吃|night market|street food|ramen|restaurants?|cuisine|cooking/i],
]
export const kits = {
  orbit: {
    title: 'Event horizon',
    water: '#040412',
    land: '#6658a4',
    accent: '#ffa76c',
    icons: ['orbit', 'probe', 'moon', 'rocket', 'sun'],
  },
  reef: {
    title: 'Midnight reef',
    water: '#075695',
    land: '#207b96',
    accent: '#36f3d6',
    icons: ['shell', 'fish', 'sub', 'anchor', 'waves'],
  },
  jurassic: {
    title: 'Lost valley',
    water: '#268e91',
    land: '#a6c94d',
    accent: '#ffc85d',
    icons: ['volcano', 'dino', 'leaf', 'egg', 'bone'],
  },
  neon: {
    title: 'Neon district',
    water: '#21194b',
    land: '#443c72',
    accent: '#fc73ec',
    icons: ['city', 'tower', 'radio', 'train', 'chip'],
  },
}
export function classify(topic, style) {
  return (
    rules.find(([, test]) => test.test(topic))?.[0] ||
    (['sakura', 'market', 'ice', 'custom', ...Object.keys(kits)].includes(style) ? style : 'custom')
  )
}
export function look(world) {
  const theme = classify(world.name, world.theme)
  if (!kits[theme]) return world
  const kit = kits[theme]
  const tone = Array.from(world.name).reduce((n, c) => (n * 33 + c.codePointAt(0)) >>> 0, 0) % 4
  const palettes = {
    orbit: ['#040412', '#090416', '#05051a', '#0c0614'],
    reef: ['#075695', '#064889', '#046985', '#085899'],
    jurassic: ['#268e91', '#307890', '#278280', '#248a97'],
    neon: ['#21194b', '#181748', '#2c1555', '#151741'],
  }
  return { ...world, theme, water: palettes[theme][tone], land: kit.land }
}
