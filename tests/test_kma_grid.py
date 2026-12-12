import importlib
import importlib.util

import pytest


def _converter():
    spec = importlib.util.find_spec("kma_grid")
    assert spec is not None, "KMA grid conversion module is not implemented yet"
    module = importlib.import_module("kma_grid")
    assert hasattr(module, "latlon_to_grid"), "KMA grid converter is missing"
    return module.latlon_to_grid


def test_cheongju_city_hall_coordinates_map_to_weather_sample_grid():
    assert _converter()(36.6424586, 127.489043) == (69, 107)


def test_other_cheongju_location_uses_its_own_grid_cell():
    assert _converter()(36.7423841, 127.4545023) == (68, 109)


def test_projection_origin_maps_to_published_reference_grid():
    assert _converter()(38.0, 126.0) == (43, 136)


@pytest.mark.parametrize(
    "latitude,longitude",
    [(float("nan"), 127.0), (36.0, float("inf")), (91.0, 127.0), (36.0, 181.0), (30.0, 126.0), (36.0, 133.0)],
)
def test_rejects_invalid_coordinates(latitude, longitude):
    with pytest.raises(ValueError):
        _converter()(latitude, longitude)


def test_rejects_coordinates_outside_kma_grid():
    with pytest.raises(ValueError):
        _converter()(0.0, 0.0)
