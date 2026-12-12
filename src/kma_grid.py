"""Convert latitude/longitude to the KMA village-forecast grid."""
import math


# KMA Lambert conformal conic projection parameters (5 km grid).
_EARTH_RADIUS_KM = 6371.00877
_GRID_SPACING_KM = 5.0
_STANDARD_PARALLELS = (30.0, 60.0)
_ORIGIN_LATITUDE = 38.0
_ORIGIN_LONGITUDE = 126.0
_ORIGIN_X = 43
_ORIGIN_Y = 136
_GRID_MAX_X = 149
_GRID_MAX_Y = 253
_DEG = math.pi / 180.0

_phi1, _phi2 = (value * _DEG for value in _STANDARD_PARALLELS)
_phi0 = _ORIGIN_LATITUDE * _DEG
_lambda0 = _ORIGIN_LONGITUDE * _DEG
_n = math.log(math.cos(_phi1) / math.cos(_phi2)) / math.log(
    math.tan(math.pi / 4 + _phi2 / 2) / math.tan(math.pi / 4 + _phi1 / 2)
)
_f = math.cos(_phi1) * math.tan(math.pi / 4 + _phi1 / 2) ** _n / _n
_rho0 = _EARTH_RADIUS_KM * _f / math.tan(math.pi / 4 + _phi0 / 2) ** _n


def latlon_to_grid(latitude, longitude):
    """Return nearest 1-based KMA grid indices ``(nx, ny)``.

    Raises ValueError for non-numeric, non-finite, out-of-range, or projected
    coordinates outside the published KMA grid rectangle.
    """
    try:
        latitude = float(latitude)
        longitude = float(longitude)
    except (TypeError, ValueError) as exc:
        raise ValueError("Latitude and longitude must be numeric") from exc

    if not math.isfinite(latitude) or not math.isfinite(longitude):
        raise ValueError("Latitude and longitude must be finite")
    if not -90.0 <= latitude <= 90.0 or not -180.0 <= longitude <= 180.0:
        raise ValueError("Latitude or longitude outside geographic range")
    if latitude == -90.0:
        raise ValueError("Coordinate is singular in this map projection")

    phi = latitude * _DEG
    tangent = math.tan(math.pi / 4 + phi / 2)
    rho = _EARTH_RADIUS_KM * _f / tangent ** _n
    theta = longitude * _DEG - _lambda0
    if theta > math.pi:
        theta -= 2 * math.pi
    elif theta < -math.pi:
        theta += 2 * math.pi
    theta *= _n

    x = rho * math.sin(theta) / _GRID_SPACING_KM + _ORIGIN_X
    y = (_rho0 - rho * math.cos(theta)) / _GRID_SPACING_KM + _ORIGIN_Y
    nx = math.floor(x + 0.5)
    ny = math.floor(y + 0.5)
    if not 1 <= nx <= _GRID_MAX_X or not 1 <= ny <= _GRID_MAX_Y:
        raise ValueError("Coordinate falls outside the KMA forecast grid")
    return nx, ny
