import { objects, position } from './astronomy'
import type { Celestial } from './astronomy'
import type { Weather } from './astronomy'

/** Choose uniformly from primary non-solar objects above the horizon. */
export function recommendCelestial(offset: number, location: number): Celestial {
  const visible = objects.filter(object =>
    object.primary && object.id !== 'sun' && object.category !== '별자리' && position(object, offset, location).alt > 0,
  )
  if (!visible.length) return objects.find(object => object.id === 'moon') ?? objects[0]
  return visible[Math.floor(Math.random() * visible.length)]
}

export function rankObservableTargets(offset: number, location: number, weather: Weather): Celestial[] {
  return objects
    .filter(object => object.primary && object.id !== 'sun' && object.category !== '별자리')
    .map(object => {
      const altitude = position(object, offset, location).alt
      // Higher altitude means less atmospheric interference; lower magnitude means brighter.
      const magnitude = object.id === 'moon'
        ? -4
        : object.visualMagnitude ?? (object.category === '심원천체' ? 7 : 5)
      const altitudeScore = Math.min(altitude, 70) * 0.7
      const brightnessScore = -magnitude * 2.5
      const cityPenalty = object.category === '심원천체' ? 12 : 0
      const cloudPenalty = weather === 'cloudy'
        ? object.category === '심원천체' ? 10 : object.category === '별' ? 4 : 2
        : 0
      return { object, altitude, score: altitudeScore + brightnessScore - cityPenalty - cloudPenalty }
    })
    .filter(candidate => candidate.altitude > 5)
    .sort((a, b) => b.score - a.score || b.altitude - a.altitude)
    .slice(0, 5)
    .map(candidate => candidate.object)
}
