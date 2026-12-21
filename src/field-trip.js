// A local expedition uses no generated facts or additional provider requests.
const routes = {
  reef: ['Dive', 'Surface', 'Descent', 'Sea floor', 'dives', 'photos'],
  orbit: ['Flight', 'Launch', 'Orbit', 'Return', 'orbits', 'signals'],
  jurassic: ['Dig', 'Survey', 'Excavation', 'Museum', 'digs', 'samples'],
  neon: ['Metro', 'Platform', 'Skybridge', 'Station', 'trains', 'passengers'],
  default: ['Trek', 'Base camp', 'Lookout', 'Campfire', 'stops', 'photos'],
}
export function fieldTrip(theme, i, source) {
  const [trip, start, middle, end, input, output] = routes[theme] || routes.default
  const host = new URL(source.url).hostname
    .replace(/^www\./, '')
    .split('.')[0]
    .slice(0, 12)
  const name = trip + ' ' + (i + 1) + ' · ' + host
  const rate = 2 + (source.title.length % 8)
  const activity = [
    { kind: 'Puzzle', question: 'Piece together the view from your expedition.' },
    {
      kind: 'Timeline',
      question: 'Imagine one day on this expedition.',
      answers: ['Morning', 'Afternoon', 'Evening'],
      details: [
        start + ' · Choose your first landmark.',
        middle + ' · Record a discovery and check its source.',
        end + ' · Save your expedition postcard.',
      ],
    },
    {
      kind: 'Lab',
      input,
      output,
      rate,
      unit: '',
      question: 'What if you counted ' + rate + ' ' + output + ' per ' + input.slice(0, -1) + '?',
    },
    {
      kind: 'Quiz',
      question: 'Which stop comes second on the imaginary trip?',
      answers: [end, start, middle],
      correct: 2,
    },
    {
      kind: 'Dial',
      question: 'Check the evidence',
      answers: ['Source', 'Context'],
      details: [
        'Follow the source link to find the author and date.',
        'Compare the excerpt with a second source before drawing conclusions.',
      ],
    },
  ][i]
  const ordinal = ['first', 'second', 'third', 'fourth', 'fifth'][i]
  return {
    name,
    activity,
    clue: 'Find the ' + ordinal + ' numbered stop on the expedition.',
    first: 'activity',
    fallback: true,
  }
}
