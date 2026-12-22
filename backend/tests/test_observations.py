import io


def _observation(lake_id, **overrides):
    return {
        "water_body_id": lake_id,
        "parameter": "DO",
        "value": 6.5,
        "unit": "mg/L",
        "observation_date": "2025-01-01",
        "source_type": "laboratory",
        "source_name": "Synthetic laboratory",
        "sampling_location": "Synthetic north station",
        "measurement_method": "Synthetic method A",
        **overrides,
    }


def test_manual_observations_are_validated_filtered_and_updated(
    client, actors, lake_id
):
    payload = _observation(lake_id)
    created = client.post(
        "/api/environmental-observations/",
        json=payload,
        headers=actors["environmental_researcher"]["headers"],
    )
    assert created.status_code == 201
    record = created.json()
    assert record["recorded_by"] == actors["environmental_researcher"]["user_id"]

    duplicate = client.post(
        "/api/environmental-observations/",
        json=payload,
        headers=actors["admin"]["headers"],
    )
    assert duplicate.status_code == 409

    payload["value"] = 7.0
    updated = client.put(
        f"/api/environmental-observations/{record['id']}",
        json={key: value for key, value in payload.items() if key != "water_body_id"},
        headers=actors["admin"]["headers"],
    )
    assert updated.status_code == 200
    assert updated.json()["value"] == 7.0
    assert updated.json()["recorded_by"] == record["recorded_by"]

    filtered = client.get(
        "/api/environmental-observations/",
        params={"water_body_id": lake_id, "parameter": "do"},
        headers=actors["reviewer"]["headers"],
    )
    assert filtered.status_code == 200
    assert len(filtered.json()) == 1


def test_observation_rejects_invalid_units_values_and_roles(
    client, actors, lake_id
):
    valid = _observation(lake_id)
    headers = actors["admin"]["headers"]
    assert client.post(
        "/api/environmental-observations/",
        json={**valid, "unit": "NTU"},
        headers=headers,
    ).status_code == 422
    assert client.post(
        "/api/environmental-observations/",
        json={**valid, "value": "NaN"},
        headers=headers,
    ).status_code == 422
    assert client.post(
        "/api/environmental-observations/",
        json={**valid, "parameter": "pH", "value": 15, "unit": "pH"},
        headers=headers,
    ).status_code == 422
    assert client.post(
        "/api/environmental-observations/",
        json={**valid, "value": -1},
        headers=headers,
    ).status_code == 422
    assert client.post(
        "/api/environmental-observations/",
        json={key: value for key, value in valid.items() if key != "parameter"},
        headers=headers,
    ).status_code == 422
    assert client.post(
        "/api/environmental-observations/",
        json={**valid, "observation_date": "not-a-date"},
        headers=headers,
    ).status_code == 422
    assert client.post(
        "/api/environmental-observations/",
        json={**valid, "water_body_id": 9999},
        headers=headers,
    ).status_code == 404
    assert client.post(
        "/api/environmental-observations/",
        json=valid,
        headers=actors["reviewer"]["headers"],
    ).status_code == 403
    assert client.get("/api/environmental-observations/").status_code == 401


def test_csv_import_is_atomic_and_keeps_satellite_records_distinct(
    client, actors, lake_id
):
    headers = actors["environmental_researcher"]["headers"]
    csv_data = (
        "parameter,value,unit,observation_date,source_type,source_name,"
        "sampling_location,measurement_method\n"
        "pH,7.1,pH,2025-01-01,satellite_derived,Synthetic satellite,"
        "Synthetic tile,Surface reflectance\n"
    )
    result = client.post(
        "/api/environmental-observations/upload-csv",
        data={"water_body_id": str(lake_id)},
        files={"file": ("synthetic.csv", io.BytesIO(csv_data.encode()), "text/csv")},
        headers=headers,
    )
    assert result.status_code == 201
    assert result.json()["imported_count"] == 1

    rows = client.get(
        "/api/environmental-observations/",
        params={"source_type": "satellite_derived"},
        headers=actors["reviewer"]["headers"],
    )
    assert len(rows.json()) == 1

    bad_csv = (
        "parameter,value,unit,observation_date,source_type\n"
        "DO,5,mg/L,2025-02-01,laboratory\n"
        "DO,-1,mg/L,2025-02-02,laboratory\n"
    )
    invalid = client.post(
        "/api/environmental-observations/upload-csv",
        data={"water_body_id": str(lake_id)},
        files={"file": ("invalid.csv", io.BytesIO(bad_csv.encode()), "text/csv")},
        headers=headers,
    )
    assert invalid.status_code == 422
    all_rows = client.get(
        "/api/environmental-observations/",
        headers=actors["reviewer"]["headers"],
    )
    assert len(all_rows.json()) == 1
