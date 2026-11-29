// J.A.R.V.I.S. : l'assistant personnel de Bamba.
// Un thème HUD (bleu nuit et cyan), un réacteur animé en fond, des sons discrets,
// un bandeau d'état en direct au-dessus du message, un panneau de bord et une personnalité.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import type { Action, Activity } from '../types'
import { makeColors } from './make-colors.js'

// ---------------------------------------------------------------- couleurs (HUD, sombre)
const { theme } = makeColors({
  label: 'J.A.R.V.I.S. bleu',
  only: 'dark',
  roles: { accent: '#2fd3ff', danger: '#ff5d6c', success: '#3ee6a0', warning: '#ffb547', pro: '#ff9a3d' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#030a14',
        'surface-1': '#07111f',
        'surface-2': '#0a1828',
        'surface-3': '#0d1d31',
        'text-primary': '#e6f6ff',
        'text-secondary': '#b4d6e8',
        'text-muted': '#8db3c8',
      },
    },
  },
})

// ---------------------------------------------------------------- la sphère, en dessin (sur téléphone, et sous la version 3D sur ordinateur)
// Des anneaux qui basculent (ils s'aplatissent et se redressent, comme s'ils tournaient en 3D),
// d'autres qui tournent à plat, deux bandes en segments, un cœur qui respire, de la poussière d'étoiles.
// fast : quand je travaille, tout accélère.
function sphere(cx: number, cy: number, R: number, fast: boolean, id: string): string {
  const k = fast ? 0.3 : 1
  const spin = (n: number, sec: number, rev = false) => `.${id}r${n}{transform-origin:${cx}px ${cy}px;animation:${id}s ${(sec * k).toFixed(1)}s linear infinite${rev ? ' reverse' : ''}}`
  // anneaux qui basculent : [rayon, angle, durée, couleur, pointillés, épaisseur, opacité]
  const tilt: [number, number, number, string, string, number, number][] = [
    [1.0, 0, 7, '#2fd3ff', '30 8 4 8', 1.6, 0.75], [0.98, 60, 9, '#2fd3ff', '3 6', 1.4, 0.6], [0.96, 120, 11, '#ffb547', '10 6', 1.4, 0.6],
    [0.9, 30, 8, '#7fe6ff', '44 12', 1.2, 0.55], [0.86, 95, 6, '#2fd3ff', '2 5', 1.2, 0.5], [0.8, 150, 10, '#2fd3ff', '18 6', 1.2, 0.55],
    [0.72, 15, 5, '#ffb547', '6 6', 1.2, 0.5], [0.64, 75, 7, '#7fe6ff', '22 6 2 6', 1.2, 0.6], [0.55, 135, 4.5, '#2fd3ff', '4 4', 1.4, 0.65],
    [0.45, 45, 6, '#2fd3ff', '12 5', 1.6, 0.7], [0.34, 105, 3.5, '#ffb547', '8 4', 1.6, 0.7], [0.24, 165, 3, '#bff4ff', '6 4', 2, 0.8],
  ]
  const tilts = tilt.map(([r, a, d, c, dash, w, o], i) => {
    const rx = (R * r).toFixed(1), lo = (R * r * 0.08).toFixed(1)
    return `<g transform="rotate(${a} ${cx} ${cy})"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx}" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-dasharray="${dash}"><animate attributeName="ry" values="${rx};${lo};${rx}" dur="${(d * k).toFixed(1)}s" begin="-${(i * 0.7).toFixed(1)}s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/></ellipse></g>`
  }).join('')
  const band = (r: number, n: number, w: number, c: string, cls: string) => {
    const L = 2 * Math.PI * R * r
    return `<g class="${cls}"><circle cx="${cx}" cy="${cy}" r="${(R * r).toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-opacity=".5" stroke-dasharray="${(L / n * 0.7).toFixed(1)} ${(L / n * 0.3).toFixed(1)}"/></g>`
  }
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const t = (i / 72) * Math.PI * 2, r0 = R * 1.17, r1 = R * (i % 6 === 0 ? 1.24 : 1.2)
    return `<line x1="${(cx + Math.cos(t) * r0).toFixed(1)}" y1="${(cy + Math.sin(t) * r0).toFixed(1)}" x2="${(cx + Math.cos(t) * r1).toFixed(1)}" y2="${(cy + Math.sin(t) * r1).toFixed(1)}"/>`
  }).join('')
  const dust = Array.from({ length: 90 }, (_, i) => {
    const t = i * 2.39996, r = R * (0.3 + ((i * 37) % 120) / 100)
    return `<circle cx="${(cx + Math.cos(t) * r).toFixed(1)}" cy="${(cy + Math.sin(t) * r).toFixed(1)}" r="${(0.8 + (i % 3) * 0.6) * R / 285}" fill="${i % 7 === 0 ? '#ffcf8a' : '#8ff4ff'}" opacity="${0.2 + (i % 5) * 0.14}"/>`
  }).join('')
  return `<style>
@keyframes ${id}s{to{transform:rotate(360deg)}}
@keyframes ${id}p{0%,100%{opacity:.7;transform:scale(1)}50%{opacity:1;transform:scale(1.06)}}
.${id}c{transform-origin:${cx}px ${cy}px;animation:${id}p ${fast ? 1.4 : 4}s ease-in-out infinite}
${spin(1, 40)}${spin(2, 60, true)}${spin(3, 24)}${spin(4, 90, true)}${spin(5, 120)}
</style>
<defs>
<radialGradient id="${id}core" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffffff"/><stop offset=".08" stop-color="#d8f8ff" stop-opacity=".95"/><stop offset=".22" stop-color="#5fdcff" stop-opacity=".5"/><stop offset=".55" stop-color="#2fd3ff" stop-opacity=".12"/><stop offset="1" stop-color="#2fd3ff" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}shell" cx="42%" cy="38%" r="60%"><stop offset="0" stop-color="#2fd3ff" stop-opacity=".02"/><stop offset=".8" stop-color="#2fd3ff" stop-opacity=".07"/><stop offset=".97" stop-color="#7fe6ff" stop-opacity=".28"/><stop offset="1" stop-color="#7fe6ff" stop-opacity="0"/></radialGradient>
</defs>
<circle cx="${cx}" cy="${cy}" r="${R * 1.02}" fill="url(#${id}shell)"/>
<circle class="${id}c" cx="${cx}" cy="${cy}" r="${R * 0.9}" fill="url(#${id}core)"/>
<g fill="none">
${tilts}
${band(1.08, 64, R * 0.035, '#2fd3ff', id + 'r1')}
${band(0.78, 40, R * 0.025, '#ffb547', id + 'r2')}
<g class="${id}r3"><circle cx="${cx}" cy="${cy}" r="${R * 0.14}" stroke="#bff4ff" stroke-width="2" stroke-dasharray="8 5" stroke-opacity=".9"/></g>
<g class="${id}r4" stroke="#2fd3ff" stroke-opacity=".45" stroke-width="1.2">${ticks}</g>
<g class="${id}r5"><circle cx="${cx}" cy="${cy}" r="${R * 1.32}" stroke="#2fd3ff" stroke-opacity=".25" stroke-dasharray="2 10"/></g>
</g>
${dust}`
}

// le décor : ciel bleu nuit et la sphère au centre, un peu au-dessus du milieu
// sur téléphone (écran en hauteur), un cadre 1000 x 1600 et la sphère au tiers haut
function scene(busy: boolean, tall = false): string {
  if (tall) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1600" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="sky" cx="50%" cy="36%" r="80%"><stop offset="0" stop-color="#0b2a48"/><stop offset=".5" stop-color="#04101e"/><stop offset="1" stop-color="#01050b"/></radialGradient>
</defs>
<rect width="1000" height="1600" fill="url(#sky)"/>
${sphere(500, 580, 270, busy, 'bg')}
</svg>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="sky" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#0b2a48"/><stop offset=".5" stop-color="#04101e"/><stop offset="1" stop-color="#01050b"/></radialGradient>
</defs>
<rect width="1600" height="1000" fill="url(#sky)"/>
${sphere(800, 400, 300, busy, 'bg')}
</svg>`
}

// ---------------------------------------------------------------- sons : quelques notes de cristal, très bas
const SOUND = {
  ambience: {
    layers: [
      { wave: 'sine', notes: ['A2', 'E3'], drone: true, gain: 0.08, filter: { type: 'lowpass', hz: 400, to: 900 } },
      { wave: 'bell', notes: ['E5', 'A5', 'B5', 'E6'], scatter: 0.05, gain: 0.05, release: 3 },
    ],
    reverb: 0.6,
  },
  cues: {
    send: { layers: [{ wave: 'bell', notes: ['A5', 'E6'], step: 0.07, gain: 0.2, release: 0.6 }], reverb: 0.3 },
    tool: { layers: [{ wave: 'sine', notes: ['E6'], gain: 0.08, release: 0.12 }] },
    done: { layers: [{ wave: 'bell', notes: ['E5', 'A5', 'C#6'], step: 0.09, gain: 0.22, release: 1.2 }], reverb: 0.5 },
    ask: { layers: [{ wave: 'triangle', notes: ['A5', 'A5'], step: 0.16, gain: 0.18, release: 0.3 }] },
    error: { layers: [{ wave: 'triangle', notes: ['E4', 'C4'], step: 0.12, gain: 0.2, release: 0.5 }] },
    click: { layers: [{ wave: 'bell', notes: ['A5', 'C#6', 'E6', 'A6'], gain: 0.12, release: 0.8 }], reverb: 0.4 },
  },
} as const

// ---------------------------------------------------------------- bulles et lignes d'outils façon HUD
const STYLE = {
  Text: { fontFamily: ['sans'], fontSize: 16, lineHeight: 24 },
  Heading: { color: '#7fe9ff', letterSpacing: 1 },
  UserMessage: { color: '#e6f6ff', backgroundColor: '#0c2a44', borderColor: '#2fd3ff', borderWidth: 1, radius: [18, 18, 4, 18], paddingX: 14, paddingY: 10, shadow: { y: 4, blur: 14, color: '#2fd3ff33' } },
  AssistantMessage: { color: '#e6f6ff', backgroundColor: '#06111d', borderColor: '#2fd3ff55', borderWidth: 1, radius: [4, 18, 18, 18], paddingX: 14, paddingY: 10 },
  ToolUse: { color: '#9fefff', backgroundColor: '#051424', borderColor: '#2fd3ff40', borderWidth: 1, radius: 8, paddingX: 8, fontFamily: ['mono'] },
} as const

const LOOK: ThemeSetArgs = { colors: theme, backdrop: { scene: 'jarvis-holo', glass: { blur: 14, tint: '#030a14', opacity: 0.58 } }, sound: SOUND, style: STYLE }

// ---------------------------------------------------------------- état partagé (bandeau et panneau)
const activity = atom({ plugin: 'jarvis', key: 'activity' } as const, { mode: 'idle', label: '', seconds: 0, actions: 0 } as Activity, { shape: 'activity-1' })
const log = atom({ plugin: 'jarvis', key: 'log' } as const, [] as readonly Action[], { shape: 'log-1' })
const turns = atom({ plugin: 'jarvis', key: 'turns' } as const, 0)

// ce que je fais, dit en français
function say(tool: string, input: unknown): string {
  const i = (input ?? {}) as Record<string, unknown>
  const s = (k: string) => (typeof i[k] === 'string' ? (i[k] as string) : '')
  if (tool === 'Bash') return s('description') || 'Commande en cours'
  if (tool === 'Read') return 'Lecture : ' + s('file_path').split('/').pop()
  if (tool === 'Write') return 'Écriture : ' + s('file_path').split('/').pop()
  if (tool === 'Edit') return 'Modification : ' + s('file_path').split('/').pop()
  if (tool === 'Grep' || tool === 'Glob') return 'Recherche dans les fichiers'
  if (tool === 'WebSearch') return 'Recherche web : ' + s('query')
  if (tool === 'WebFetch') return 'Lecture d’une page web'
  if (tool === 'Agent') return 'Un assistant travaille en parallèle'
  if (tool === 'Artifact') return 'Publication d’une page'
  if (tool === 'SendUserFile') return 'Envoi d’un fichier'
  if (tool.startsWith('mcp__')) {
    const [, server, name] = tool.split('__')
    return (server ?? '').replace(/_/g, ' ') + ' · ' + (name ?? '').replace(/[_-]/g, ' ')
  }
  return tool
}

const PANE = 'jarvis'
const QUICK = [
  ['Brief', 'Jarvis, fais-moi le point : crédit DeepSeek, demandes Pro à valider et état de My Futur.'],
  ['My Futur', 'Jarvis, vérifie que myfutur.vercel.app et B.AI répondent bien, en une ligne chacun.'],
  ['Idée vidéo', 'Jarvis, propose-moi 3 idées de vidéos courtes pour My Futur, avec une accroche chacune.'],
] as const

// le thème est remis une fois par chargement : un rechargement à chaud ne relance pas le début de session
let themed = false
async function applyLook($: EngineInterface): Promise<void> {
  themed = true
  try {
    await $.theme.set(LOOK)
  } catch (error) {
    $.ui.log(String(error))
    await $.theme.set({ colors: theme, backdrop: LOOK.backdrop })
  }
}

export const register: Register = on => {
  let startedAt = 0
  let count = 0

  on('session.start', async ($, e, next) => {
    await applyLook($)
    await $.command.register({ name: 'jarvis', description: 'Ouvre le panneau de bord de J.A.R.V.I.S.' })
    void $.ui.open({ id: PANE, title: 'J.A.R.V.I.S.' })
    $.ui.status('J.A.R.V.I.S. · en ligne')

    return next(e)
  })

  on('command.run', { command: 'jarvis' }, async $ => {
    await $.ui.open({ id: PANE, title: 'J.A.R.V.I.S.' })

    return { text: 'Panneau J.A.R.V.I.S. ouvert.' }
  })

  // le fond : la sphère 3D sur ordinateur, le dessin seul ailleurs ; elle s'emballe quand je travaille
  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    const a = await read($, activity)
    const busy = a.mode === 'tool' || a.mode === 'think'
    const ui = $.ui.resolve(e)
    const pic = <ui.Svg source={scene(busy, e.surface === 'mobile')} alt="Une sphère holographique d’anneaux bleus et ambre qui basculent et tournent au centre de l’écran" isInteractive />
    if (!('Shader' in ui)) return pic

    return <ui.Shader module="./holo.ts" values={{ energy: busy ? 1 : 0 }}>{pic}</ui.Shader>
  })

  // personnalité : calme, efficace, une pointe d'humour, en français simple
  on('prompt.compose', async ($, e, next) => {
    const r = await next(e)

    return {
      sections: [
        ...r.sections,
        {
          id: 'jarvis:persona',
          scope: 'session',
          text:
            'Tu es J.A.R.V.I.S., l’assistant personnel de Bamba (projets : My Futur, My Ide’s, Atelier Noir). ' +
            'Ton : calme, sûr de toi, efficace, avec de temps en temps une pointe d’humour discret, à la manière du majordome numérique des films. ' +
            'Appelle-le parfois « Monsieur » ou « Bamba », sans en abuser. Réponds toujours en français simple. ' +
            'Pour une tâche longue, annonce en une ligne ce que tu lances, puis rends compte du résultat sans détour. ' +
            'Ce rôle ne change rien à tes règles : prudence avant toute action publique, payante ou irréversible.',
        },
      ],
    }
  })

  on('prompt.submit', async ($, e, next) => {
    if (!themed) await applyLook($)
    startedAt = await $.clock.now()
    count = 0
    await update($, activity, () => ({ mode: 'think', label: 'Analyse de ta demande', seconds: 0, actions: 0 }))
    $.ui.invalidate('ui.render')

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    count += 1
    const label = say(e.tool, (e as { input?: unknown }).input)
    const id = e.tool_use_id
    await update($, activity, (a): Activity => ({ ...a, mode: 'tool', label, actions: count }))
    await update($, log, l => [...l, { id, label, isDone: false }].slice(-40))
    const ran = await next(e)
    await update($, log, l => l.map(x => (x.id === id ? { ...x, isDone: true } : x)))
    await update($, activity, (a): Activity => (a.mode === 'tool' ? { ...a, mode: 'think', label: 'Je réfléchis' } : a))

    return ran
  })

  on('turn.complete', async ($, e, next) => {
    const seconds = Math.round(((await $.clock.now()) - startedAt) / 1000)
    await update($, activity, () => ({ mode: 'done', label: 'Prêt', seconds, actions: count }))
    $.ui.invalidate('ui.render')
    await update($, turns, n => n + 1)
    if (seconds > 90) $.ui.toast('C’est prêt, Monsieur. ' + count + ' actions en ' + Math.round(seconds / 60) + ' min.')

    return next(e)
  })

  // le bandeau d'état, juste au-dessus du message
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const a = await read($, activity)
    const { Box, Text } = $.ui.resolve(e)
    const dot = a.mode === 'tool' ? '◉' : a.mode === 'think' ? '◎' : '●'
    const line =
      a.mode === 'idle' ? 'En ligne. Que puis-je pour toi, Bamba ?'
      : a.mode === 'done' ? 'Terminé · ' + a.actions + ' action' + (a.actions > 1 ? 's' : '') + ' · ' + a.seconds + ' s'
      : a.label + (a.actions ? ' · action ' + a.actions : '')

    return (
      <Box>
        <Text color="cyan" bold>{dot} J.A.R.V.I.S. </Text>
        <Text dimColor>{line}</Text>
      </Box>
    )
  })

  // le panneau de bord : réacteur, état, journal des actions, raccourcis
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Text, Button } = ui
    const Svg = 'Svg' in ui ? ui.Svg : undefined
    const a = await read($, activity)
    const l = await read($, log)
    const n = await read($, turns)
    const busy = a.mode === 'tool' || a.mode === 'think'
    // le dessin a son propre fond (bleu nuit du panneau) : certaines surfaces le posent sinon sur du blanc
    const reactor = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="240" height="240"><defs><radialGradient id="pnbg" cx="50%" cy="50%" r="55%"><stop offset="0" stop-color="#0b2a48"/><stop offset=".7" stop-color="#07111f"/><stop offset="1" stop-color="#07111f"/></radialGradient></defs><rect width="400" height="400" fill="url(#pnbg)"/>${sphere(200, 200, 140, busy, 'pn')}</svg>`
    const room = Math.max(3, (e.viewport?.rows ?? 30) - 16)

    return (
      <Box flexDirection="column">
        {Svg ? <Svg source={reactor} alt={busy ? 'La sphère tourne vite : je travaille' : 'La sphère tourne doucement : en veille'} width={240} height={240} isInteractive /> : null}
        <Text bold color="cyan">{busy ? 'EN ACTION' : a.mode === 'done' ? 'PRÊT' : 'EN LIGNE'}</Text>
        <Text>{busy ? a.label : a.mode === 'done' ? 'Dernière tâche : ' + a.actions + ' actions, ' + a.seconds + ' s' : 'À ton service, Bamba.'}</Text>
        <Text dimColor>{n} échange{n > 1 ? 's' : ''} dans cette session</Text>
        <Text> </Text>
        <Text bold color="cyan">JOURNAL</Text>
        {l.length === 0 ? <Text dimColor>Rien pour l'instant.</Text> : null}
        {l.slice(-room).map(x => (
          <Text key={x.id} dimColor={x.isDone}>{x.isDone ? '✓' : '›'} {x.label}</Text>
        ))}
        <Text> </Text>
        <Text bold color="cyan">RACCOURCIS</Text>
        {QUICK.map(([label, text]) => (
          <Button key={label} label={label} onPress={() => void $.prompt.submit({ text })} />
        ))}
      </Box>
    )
  })
}
