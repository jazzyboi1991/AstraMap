import { lunarIllumination, objects, position } from './astronomy'
import type { Celestial, Weather } from './astronomy'

type RankedTarget = { object: Celestial; score: number; altitude: number }

/** Keep the home recommendation varied while sampling only from the best visible targets. */
export function recommendCelestial(offset: number, location: number): Celestial {
  const shortlist = rankObservableTargets(offset, location, 'unavailable').slice(0, 3)
  if (!shortlist.length) return objects.find(object => object.id === 'moon') ?? objects[0]
  return shortlist[Math.floor(Math.random() * shortlist.length)]
}

const recommendationCandidates = (pool: Celestial[]) => pool.filter(object =>
  object.id !== 'sun' && object.category !== '별자리' && (
    object.primary || (object.category === '별' && object.visualMagnitude != null && object.visualMagnitude <= 1.5)
  ),
)

function scoreTargets(offset: number, location: number, weather: Weather, pool: Celestial[]): RankedTarget[] {
  const sun = pool.find(object => object.id === 'sun') ?? objects.find(object => object.id === 'sun')
  const sunAltitude = sun ? position(sun, offset, location).alt : -90
  const moonLight = lunarIllumination(offset)
  const daylight = sunAltitude > -6

  return recommendationCandidates(pool).map(object => {
    const altitude = position(object, offset, location).alt
    const magnitude = object.visualMagnitude
    const altitudeScore = altitude >= 0
      ? Math.min(32, Math.max(0, altitude - 5) * .58)
      : -24 - Math.min(24, Math.abs(altitude)) * .55
    const brightnessScore = object.id === 'moon'
      ? Math.min(18, 4 + Math.sqrt(moonLight) * 14)
      : magnitude == null ? 0 : Math.min(15, Math.max(0, (4 - magnitude) * 2))
    const cityPenalty = object.category === '심원천체' ? 18
      : object.category === '별' && (magnitude ?? 99) > 1.5 ? 6 : 0
    const moonPenalty = object.id === 'moon' && moonLight < .12 ? 15 : 0
    const daylightPenalty = daylight
      ? object.id === 'moon' ? 10 : object.category === '태양계' ? 28 : 48
      : sunAltitude > -12 && object.category !== '태양계' ? 10 : 0
    const cloudPenalty = weather === 'cloudy'
      ? object.category === '심원천체' ? 12 : object.category === '별' ? 8 : 5
      : 0
    const score = altitudeScore + brightnessScore + (object.category === '태양계' ? 2 : 0)
      - cityPenalty - moonPenalty - daylightPenalty - cloudPenalty
    return { object, score, altitude }
  }).sort((a, b) => b.score - a.score || b.altitude - a.altitude || a.object.name.localeCompare(b.object.name, 'ko-KR'))
}

const observableNow = ({ object, altitude }: RankedTarget, sunAltitude: number, moonLight: number) => altitude >= 10
  && (sunAltitude <= -6 || (object.id === 'moon' && moonLight >= .25 && altitude >= 25))

/** Rank currently observable, practical targets for the home screen. */
export function rankObservableTargets(offset: number, location: number, weather: Weather): Celestial[] {
  const sun = objects.find(object => object.id === 'sun')
  const sunAltitude = sun ? position(sun, offset, location).alt : -90
  const moonLight = lunarIllumination(offset)
  return scoreTargets(offset, location, weather, objects)
    .filter(candidate => observableNow(candidate, sunAltitude, moonLight))
    .slice(0, 5)
    .map(({ object }) => object)
}

/** Rank practical targets first; leave the rest of the encyclopedia available after them. */
export function sortByObservability(list: Celestial[], offset: number, location: number, weather: Weather): Celestial[] {
  const sun = objects.find(object => object.id === 'sun')
  const sunAltitude = sun ? position(sun, offset, location).alt : -90
  const moonLight = lunarIllumination(offset)
  const scores = scoreTargets(offset, location, weather, list)
  const ranked = scores.filter(candidate => observableNow(candidate, sunAltitude, moonLight)).map(item => item.object)
  const candidateIds = new Set(scores.map(({ object }) => object.id))
  const notCurrentlyObservable = scores.filter(candidate => !observableNow(candidate, sunAltitude, moonLight)).map(item => item.object)
  const remaining = list.filter(object => !candidateIds.has(object.id))
    .sort((a, b) => Number(b.primary) - Number(a.primary)
      || (a.visualMagnitude ?? Number.POSITIVE_INFINITY) - (b.visualMagnitude ?? Number.POSITIVE_INFINITY)
      || a.name.localeCompare(b.name, 'ko-KR'))
  return [...ranked, ...notCurrentlyObservable, ...remaining]
}
