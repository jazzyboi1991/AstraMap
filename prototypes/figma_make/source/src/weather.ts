import type { Weather } from './astronomy'

export type WeatherConditions = {
  time: string
  temperatureC: number | null
  apparentTemperatureC: number | null
  humidityPercent: number | null
  cloudCoverPercent: number | null
  precipitationMm: number | null
  precipitationProbabilityPercent: number | null
  weatherCode: number | null
  windSpeedMs: number | null
  windDirectionDegrees: number | null
}

export type WeatherReport = {
  current: WeatherConditions
  hourly: WeatherConditions[]
}

type ApiValues = Record<string, number | string | null | undefined>
type OpenMeteoResponse = {
  current?: ApiValues
  hourly?: {
    time?: string[]
    temperature_2m?: (number | null)[]
    apparent_temperature?: (number | null)[]
    relative_humidity_2m?: (number | null)[]
    cloud_cover?: (number | null)[]
    precipitation?: (number | null)[]
    precipitation_probability?: (number | null)[]
    weather_code?: (number | null)[]
    wind_speed_10m?: (number | null)[]
    wind_direction_10m?: (number | null)[]
  }
}

const asNumber = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : null
const asTime = (value: unknown) => typeof value === 'string' ? value : ''

function normalizeTime(value: string) {
  // Open-Meteo returns local wall time when a named timezone is requested.
  if (!value) return ''
  return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}+09:00`
}

function conditionFromApi(values: ApiValues, precipitationProbabilityPercent: number | null = null): WeatherConditions {
  return {
    time: normalizeTime(asTime(values.time)),
    temperatureC: asNumber(values.temperature_2m),
    apparentTemperatureC: asNumber(values.apparent_temperature),
    humidityPercent: asNumber(values.relative_humidity_2m),
    cloudCoverPercent: asNumber(values.cloud_cover),
    precipitationMm: asNumber(values.precipitation),
    precipitationProbabilityPercent,
    weatherCode: asNumber(values.weather_code),
    windSpeedMs: asNumber(values.wind_speed_10m),
    windDirectionDegrees: asNumber(values.wind_direction_10m),
  }
}

export async function fetchOpenMeteoWeather(latitude: number, longitude: number, signal?: AbortSignal): Promise<WeatherReport> {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m',
    timezone: 'Asia/Seoul',
    timeformat: 'iso8601',
    wind_speed_unit: 'ms',
    forecast_days: '2',
    past_days: '1',
  }).toString()

  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`Weather service returned ${response.status}`)
  const data = await response.json() as OpenMeteoResponse
  const times = data.hourly?.time
  if (!data.current || !data.hourly || !times?.length) throw new Error('Weather response is incomplete')

  const hourly = data.hourly
  const forecast = times.map((time, index) => conditionFromApi({
    time,
    temperature_2m: hourly.temperature_2m?.[index],
    apparent_temperature: hourly.apparent_temperature?.[index],
    relative_humidity_2m: hourly.relative_humidity_2m?.[index],
    cloud_cover: hourly.cloud_cover?.[index],
    precipitation: hourly.precipitation?.[index],
    weather_code: hourly.weather_code?.[index],
    wind_speed_10m: hourly.wind_speed_10m?.[index],
    wind_direction_10m: hourly.wind_direction_10m?.[index],
  }, asNumber(hourly.precipitation_probability?.[index])))

  const currentTime = normalizeTime(asTime(data.current.time))
  const currentEpoch = Date.parse(currentTime)
  const nearestHour = forecast.reduce<WeatherConditions | null>((nearest, item) => {
    if (!nearest) return item
    return Math.abs(Date.parse(item.time) - currentEpoch) < Math.abs(Date.parse(nearest.time) - currentEpoch) ? item : nearest
  }, null)

  return {
    current: conditionFromApi(data.current, nearestHour?.precipitationProbabilityPercent ?? null),
    hourly: forecast,
  }
}

export function weatherAt(report: WeatherReport | null, date: Date): WeatherConditions | null {
  if (!report) return null
  const requested = date.getTime()
  const nearest = report.hourly.reduce<WeatherConditions | null>((best, item) => {
    if (!best) return item
    return Math.abs(Date.parse(item.time) - requested) < Math.abs(Date.parse(best.time) - requested) ? item : best
  }, null)
  if (!nearest || Math.abs(Date.parse(nearest.time) - requested) > 90 * 60_000) return report.current
  return nearest
}

export function describeWeather(code: number | null) {
  if (code === null) return '상태 확인 중'
  if (code === 0) return '맑음'
  if (code === 1) return '대체로 맑음'
  if (code === 2) return '구름 조금'
  if (code === 3) return '흐림'
  if (code === 45 || code === 48) return '안개'
  if ([51, 53, 55, 56, 57].includes(code)) return '이슬비'
  if ([61, 63, 65, 66, 67].includes(code)) return '비'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '눈'
  if ([80, 81, 82].includes(code)) return '소나기'
  if ([95, 96, 99].includes(code)) return '뇌우'
  return '날씨 정보'
}

export function weatherStatusFor(conditions: WeatherConditions | null): Weather {
  if (!conditions) return 'unavailable'
  const code = conditions.weatherCode
  const unsettledCode = code === 3 || code === 45 || code === 48 || (code !== null && code >= 51)
  if (unsettledCode || (conditions.cloudCoverPercent ?? 0) >= 70 || (conditions.precipitationProbabilityPercent ?? 0) >= 45 || (conditions.precipitationMm ?? 0) >= 0.1) return 'cloudy'
  return 'ready'
}

export function windDirectionLabel(degrees: number | null) {
  if (degrees === null) return '정보 없음'
  return ['북', '북북동', '북동', '동북동', '동', '동남동', '남동', '남남동', '남', '남남서', '남서', '서남서', '서', '서북서', '북서', '북북서'][Math.round(degrees / 22.5) % 16] + '풍'
}

export function formatWeatherTime(time: string) {
  if (!time) return '시각 정보 없음'
  return new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(time))
}
