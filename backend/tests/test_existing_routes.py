def test_existing_health_auth_and_lake_routes(
    client, actors, test_database
):
    assert client.get("/api/health").status_code == 200
    profile = client.get(
        "/api/auth/me",
        headers=actors["reviewer"]["headers"],
    )
    assert profile.status_code == 200
    assert profile.json()["role"] == "reviewer"

    created = client.post(
        "/api/water-bodies/",
        headers=actors["admin"]["headers"],
        json={
            "name": "Synthetic Regression Lake",
            "location": "Synthetic regression location",
        },
    )
    assert created.status_code == 201
    water_body_id = created.json()["id"]
    assert client.get(
        f"/api/water-bodies/{water_body_id}",
        headers=actors["reviewer"]["headers"],
    ).status_code == 200

    update = {
        "name": "Updated Synthetic Regression Lake",
        "location": "Synthetic regression location",
    }
    assert client.put(
        f"/api/water-bodies/{water_body_id}",
        json=update,
        headers=actors["reviewer"]["headers"],
    ).status_code == 403


def test_restoration_official_can_create_activity(client, actors, lake_id):
    response = client.post(
        "/api/restoration-activities/",
        headers=actors["restoration_official"]["headers"],
        json={
            "water_body_id": lake_id,
            "activity_type": "Synthetic inspection",
            "description": "Synthetic role-access regression test.",
            "start_date": "2025-03-10",
            "status": "ongoing",
        },
    )
    assert response.status_code == 201
    assert response.json()["reported_by"] == actors["restoration_official"]["user_id"]
