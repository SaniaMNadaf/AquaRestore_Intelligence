def test_restoration_create_retrieve_update_and_attribute(
    client, actors, lake_id
):
    activity = {
        "water_body_id": lake_id,
        "activity_type": "Native planting",
        "description": "Synthetic restoration activity for API testing.",
        "start_date": "2025-01-10",
        "end_date": "2025-01-12",
        "status": "completed",
    }
    created = client.post(
        "/api/restoration-activities/",
        json=activity,
        headers=actors["admin"]["headers"],
    )
    assert created.status_code == 201
    record = created.json()
    assert record["reported_by"] == actors["admin"]["user_id"]
    assert client.get(
        f"/api/restoration-activities/{record['id']}",
        headers=actors["reviewer"]["headers"],
    ).status_code == 200

    activity["description"] = "Updated synthetic restoration activity."
    updated = client.put(
        f"/api/restoration-activities/{record['id']}",
        json=activity,
        headers=actors["admin"]["headers"],
    )
    assert updated.status_code == 200
    assert updated.json()["description"] == activity["description"]
    assert updated.json()["reported_by"] == actors["admin"]["user_id"]


def test_restoration_validation_and_roles(client, actors, lake_id):
    valid = {
        "water_body_id": lake_id,
        "activity_type": "Planting",
        "description": "Synthetic activity for validation testing.",
        "start_date": "2025-02-10",
        "status": "planned",
    }
    assert client.post(
        "/api/restoration-activities/",
        json={**valid, "water_body_id": 9999},
        headers=actors["admin"]["headers"],
    ).status_code == 404
    assert client.post(
        "/api/restoration-activities/",
        json={**valid, "end_date": "2025-02-09"},
        headers=actors["admin"]["headers"],
    ).status_code == 422
    assert client.post(
        "/api/restoration-activities/",
        json={**valid, "status": "unknown"},
        headers=actors["admin"]["headers"],
    ).status_code == 422
    assert client.post(
        "/api/restoration-activities/",
        json=valid,
        headers=actors["reviewer"]["headers"],
    ).status_code == 403
    assert client.post(
        "/api/restoration-activities/",
        json=valid,
    ).status_code == 401


def test_authentication_rejects_expired_token(
    client, expired_headers
):
    assert client.get(
        "/api/restoration-activities/",
        headers=expired_headers,
    ).status_code == 401
