"""Parent-child linking, verification code flow, revocation, and consent tests."""


def test_parent_child_verification_and_revocation_flow(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    parent_headers = {"Authorization": f"Bearer {env.tokens['parent1']}"}
    student_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}
    student1_id = env.ids["student1_id"]
    student2_id = env.ids["student2_id"]

    # 1. Parent initiates link request
    req_res = c.post(
        "/api/v1/parents/child-link-requests",
        headers=parent_headers,
        json={"student_email": "aarav@example.com", "relationship_type": "mother"},
    )
    assert req_res.status_code == 201
    rel = req_res.json()["data"]
    rel_id = rel["id"]
    code = rel["verification_code"]
    assert rel["verification_status"] == "pending"
    assert code is not None

    # 2. While pending, parent CANNOT view child's progress or results
    assert c.get(f"/api/v1/parents/children/{student1_id}/progress", headers=parent_headers).status_code == 403
    assert c.get(f"/api/v1/parents/children/{student1_id}/assessments", headers=parent_headers).status_code == 403

    # 3. Wrong verification code fails
    bad_ver = c.post(
        "/api/v1/parents/child-link-requests/verify-code",
        headers=student_headers,
        json={"relationship_id": rel_id, "verification_code": "WRONGCODE"},
    )
    assert bad_ver.status_code == 422

    # 4. Student verifies using the real code
    ok_ver = c.post(
        "/api/v1/parents/child-link-requests/verify-code",
        headers=student_headers,
        json={"relationship_id": rel_id, "verification_code": code},
    )
    assert ok_ver.status_code == 200
    assert ok_ver.json()["data"]["verification_status"] == "verified"

    # 5. Verified parent can view student1 progress, weak topics, and manage consents
    prog = c.get(f"/api/v1/parents/children/{student1_id}/progress", headers=parent_headers)
    assert prog.status_code == 200
    assert prog.json()["data"]["student_id"] == student1_id

    consent = c.put(
        "/api/v1/parents/consents",
        headers=parent_headers,
        json={
            "student_id": student1_id,
            "consent_type": "ai_tutor_usage",
            "consent_status": "granted",
            "notes": "Parent approved AI tutor usage",
        },
    )
    assert consent.status_code == 200
    assert consent.json()["data"]["consent_status"] == "granted"

    # 6. Parent STILL cannot access unrelated student2
    assert c.get(f"/api/v1/parents/children/{student2_id}/progress", headers=parent_headers).status_code == 403

    # 7. Revoke relationship -> access is immediately denied again
    rev = c.patch(
        f"/api/v1/parents/child-link-requests/{rel_id}",
        headers=student_headers,
        json={"action": "revoke"},
    )
    assert rev.status_code == 200
    assert rev.json()["data"]["verification_status"] == "revoked"
    assert c.get(f"/api/v1/parents/children/{student1_id}/progress", headers=parent_headers).status_code == 403


def test_parent_child_field_tampering_and_self_verify_blocked(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    parent_headers = {"Authorization": f"Bearer {env.tokens['parent1']}"}
    student1_id = env.ids["student1_id"]
    student2_id = env.ids["student2_id"]

    # Attempt to supply forged parent_id, verification_status='verified', verified_by, verified_at on creation
    tampered_create = c.post(
        "/api/v1/parents/child-link-requests",
        headers=parent_headers,
        json={
            "student_email": "aarav@example.com",
            "relationship_type": "mother",
            "parent_id": student2_id,
            "student_id": student2_id,
            "verification_status": "verified",
            "verified_by": env.ids["admin1_id"],
            "verified_at": "2026-01-01T00:00:00Z",
            "verification_code_hash": "tampered",
        },
    )
    assert tampered_create.status_code == 201
    created_rel = tampered_create.json()["data"]
    rel_id = created_rel["id"]
    assert created_rel["parent_id"] == env.ids["parent1_id"]
    assert created_rel["student_id"] == student1_id
    assert created_rel["verification_status"] == "pending"
    assert created_rel["verified_at"] is None

    # Parent cannot self-verify their own pending link request
    self_verify = c.patch(
        f"/api/v1/parents/child-link-requests/{rel_id}",
        headers=parent_headers,
        json={
            "action": "verify",
            "parent_id": student2_id,
            "student_id": student2_id,
            "verified_by": env.ids["parent1_id"],
        },
    )
    assert self_verify.status_code == 403

    # Verify stored DB row remained completely untampered
    stored_row = [r for r in env.manager.db["parent_child_relationships"] if r["id"] == rel_id][0]
    assert stored_row["parent_id"] == env.ids["parent1_id"]
    assert stored_row["student_id"] == student1_id
    assert stored_row["verification_status"] == "pending"
    assert stored_row.get("verified_by") is None
    assert stored_row.get("verified_at") is None
