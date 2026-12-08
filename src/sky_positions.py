"""Local, topocentric astronomical positions; angles are degrees, north through east."""
import argparse
from datetime import datetime, timezone
import json
import math
from pathlib import Path

from skyfield.api import Star, load, load_file, wgs84

ROOT = Path(__file__).resolve().parents[1]
ASTRONOMY = ROOT / 'data/raw/astronomy'
PLANETS = {
    'sun': ('sun', 'body'), 'moon': ('moon', 'body'),
    'mercury': ('mercury', 'body'), 'venus': ('venus', 'body'),
    'mars': ('mars barycenter', 'planetary_system_barycenter'),
    'jupiter': ('jupiter barycenter', 'planetary_system_barycenter'),
    'saturn': ('saturn barycenter', 'planetary_system_barycenter'),
    'uranus': ('uranus barycenter', 'planetary_system_barycenter'),
    'neptune': ('neptune barycenter', 'planetary_system_barycenter'),
}


class SkyCalculator:
    def __init__(self, ephemeris=None, hipparcos=None, gaia_review=None):
        path = Path(ephemeris) if ephemeris else ASTRONOMY / 'jpl_de440s/de440s.bsp'
        self.ephemeris = load_file(str(path))
        self.hipparcos = Path(hipparcos) if hipparcos else ASTRONOMY / 'hipparcos_esa_1997/hip_main.dat'
        self.gaia_review = (Path(gaia_review) if gaia_review else
                            ROOT / 'data/processed/astronomy/catalog/gaia_dr3_named_star_review.csv')
        self.timescale = load.timescale(builtin=True)
        self._star_rows = None
        self._gaia_rows = None

    def _observer(self, latitude, longitude, when, elevation_m):
        if not all(math.isfinite(v) for v in (latitude, longitude, elevation_m)):
            raise ValueError('Location values must be finite')
        if not -90 <= latitude <= 90 or not -180 <= longitude <= 180:
            raise ValueError('Latitude or longitude outside valid range')
        if when.tzinfo is None or when.utcoffset() is None:
            raise ValueError('Time must include a UTC offset')
        t = self.timescale.from_datetime(when.astimezone(timezone.utc))
        site = self.ephemeris['earth'] + wgs84.latlon(latitude, longitude, elevation_m=elevation_m)
        return site.at(t)

    @staticmethod
    def _result(observer, target, kind):
        alt, az, _ = observer.observe(target).apparent().altaz()
        return {'altitude_deg': float(alt.degrees), 'azimuth_deg': float(az.degrees),
                'above_geometric_horizon': bool(alt.degrees > 0), 'target_kind': kind,
                'refraction_applied': False}

    def solar_system(self, name, latitude, longitude, when, elevation_m=0):
        try:
            target, kind = PLANETS[name.lower()]
        except (KeyError, AttributeError):
            raise ValueError(f'Unsupported solar-system target: {name}')
        return self._result(self._observer(latitude, longitude, when, elevation_m), self.ephemeris[target], kind)

    def star(self, hip, latitude, longitude, when, elevation_m=0):
        if self._gaia_rows is None:
            import csv
            candidates = {}
            ambiguous = set()
            if self.gaia_review.exists():
                with self.gaia_review.open(encoding='utf-8', newline='') as handle:
                    for row in csv.DictReader(handle):
                        if (row.get('gaia_measurement_review') !=
                                'quality_screen_candidate_component_unverified'):
                            continue
                        try:
                            candidate_hip = int(row['hip'])
                            source_id = int(row['gaia_dr3_source_id'])
                            solution = int(row['astrometric_params_solved'])
                            ruwe = float(row['ruwe'])
                            ra, dec = float(row['ra']), float(row['dec'])
                            pmra, pmdec = float(row['pmra']), float(row['pmdec'])
                        except (KeyError, TypeError, ValueError):
                            continue
                        if (solution not in (31, 95) or ruwe > 1.4
                                or row.get('duplicated_source', '').lower() != 'false'
                                or not all(math.isfinite(v) for v in (ra, dec, pmra, pmdec))
                                or not -90 <= dec <= 90):
                            continue
                        normalized = dict(row, _source_id=source_id)
                        existing = candidates.get(candidate_hip)
                        if existing and existing['_source_id'] != source_id:
                            ambiguous.add(candidate_hip)
                        else:
                            candidates[candidate_hip] = normalized
            self._gaia_rows = {hip_id: row for hip_id, row in candidates.items()
                               if hip_id not in ambiguous}
        gaia = self._gaia_rows.get(hip)
        if gaia:
            def optional_float(key):
                try:
                    value = float(gaia[key])
                    return value if math.isfinite(value) else None
                except (KeyError, TypeError, ValueError):
                    return None

            parallax = optional_float('parallax')
            radial_velocity = optional_float('radial_velocity')
            star = Star(
                ra_hours=float(gaia['ra']) / 15,
                dec_degrees=float(gaia['dec']),
                # Gaia pmra is mu_alpha*cos(dec), matching Skyfield's tangent-plane input.
                ra_mas_per_year=float(gaia['pmra']),
                dec_mas_per_year=float(gaia['pmdec']),
                parallax_mas=parallax if parallax is not None and parallax > 0 else 0.0,
                radial_km_per_s=radial_velocity or 0.0,
                epoch=self.timescale.tt(2016.0),
            )
            result = self._result(self._observer(latitude, longitude, when, elevation_m),
                                  star, 'gaia_dr3_hipparcos2_best_neighbour')
            result.update({
                'astrometry_source': 'Gaia DR3',
                'astrometry_source_id': str(gaia['_source_id']),
                'astrometry_reference_epoch': 'J2016.0 TCB',
                'astrometry_quality': 'solution_31_or_95_ruwe_le_1.4_not_duplicated',
                'component_identity': 'unverified; Gaia source is matched to HIP, not to a confirmed named subcomponent',
                'assumptions': [s for s, missing in [
                    ('parallax_not_used', parallax is None or parallax <= 0),
                    ('radial_velocity_not_used', radial_velocity is None),
                    ('Gaia TCB reference epoch represented as TT J2016.0; epoch-scale offset is negligible for this display', False),
                ] if missing or s.startswith('Gaia ')],
            })
            return result

        if self._star_rows is None:
            with self.hipparcos.open(encoding='ascii') as handle:
                self._star_rows = {int(line[8:14]): line for line in handle if line[8:14].strip()}
        line = self._star_rows.get(hip)
        if not line:
            raise ValueError(f'Unknown HIP: {hip}')
        def value(a, b):
            return float(line[a:b]) if line[a:b].strip() else None
        ra, dec = value(51, 63), value(64, 76)
        if ra is None or dec is None:
            raise ValueError(f'HIP {hip} has no decimal astrometric coordinates')
        pm_ra, pm_dec, parallax = value(87, 95), value(96, 104), value(79, 86)
        star = Star(ra_hours=ra / 15, dec_degrees=dec,
                    ra_mas_per_year=pm_ra or 0.0, dec_mas_per_year=pm_dec or 0.0,
                    parallax_mas=parallax if parallax is not None and parallax > 0 else 0.0,
                    epoch=self.timescale.tt(1991.25))
        result = self._result(self._observer(latitude, longitude, when, elevation_m), star, 'hipparcos_entry')
        result.update({'astrometry_source': 'Hipparcos',
                       'astrometry_reference_epoch': 'J1991.25',
                       'component_identity': 'unverified; HIP entry may represent a system or unresolved photocentre'})
        result['assumptions'] = ([s for s, missing in [('missing_proper_motion_assumed_zero', pm_ra is None or pm_dec is None),
                                                       ('parallax_not_used', parallax is None or parallax <= 0)] if missing]
                                 + ['radial_velocity_not_used', 'component_identity_unverified'])
        return result


def main():
    parser = argparse.ArgumentParser(description='Compute local apparent altitude and azimuth')
    parser.add_argument('--latitude', type=float, required=True)
    parser.add_argument('--longitude', type=float, required=True)
    parser.add_argument('--elevation', type=float, default=0)
    parser.add_argument('--time', required=True, help='ISO 8601 with offset, e.g. 2026-12-06T21:00:00+09:00')
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--body', choices=sorted(PLANETS))
    group.add_argument('--hip', type=int)
    args = parser.parse_args()
    when = datetime.fromisoformat(args.time.replace('Z', '+00:00'))
    calc = SkyCalculator()
    result = (calc.solar_system(args.body, args.latitude, args.longitude, when, args.elevation)
              if args.body else calc.star(args.hip, args.latitude, args.longitude, when, args.elevation))
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
