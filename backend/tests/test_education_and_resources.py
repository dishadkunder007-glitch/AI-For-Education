"""Education dashboard routing, curriculum catalog, resource filtering, and storage validation tests."""

import uuid


def test_student_education_experience_routing(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    s1_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}

    # Saved Class 4 routes to nursery_to_5 dashboard with phonics/voice tutor support
    exp1 = c.get("/api/v1/profiles/me/education-experience", headers=s1_headers)
    assert exp1.status_code == 200
    assert exp1.json()["data"]["experience_group"] == "nursery_to_5"
    assert "voice_tutor" in exp1.json()["data"]["supported_features"]

    # Advancing to Class 8 routes to classes_6_to_10
    upd_c8 = c.patch(
        "/api/v1/profiles/me/education-experience",
        headers=s1_headers,
        json={"education_level_id": env.ids["class8_id"], "board_id": env.ids["cbse_id"]},
    )
    assert upd_c8.status_code == 200
    assert upd_c8.json()["data"]["experience_group"] == "classes_6_to_10"
    assert "mock_examinations" in upd_c8.json()["data"]["supported_features"]

    # Advancing to 1st PUC without a stream fails validation
    bad_puc = c.patch(
        "/api/v1/profiles/me/education-experience",
        headers=s1_headers,
        json={"education_level_id": env.ids["puc1_id"], "board_id": env.ids["cbse_id"]},
    )
    assert bad_puc.status_code == 422

    # 1st PUC with Science stream succeeds
    ok_puc = c.patch(
        "/api/v1/profiles/me/education-experience",
        headers=s1_headers,
        json={
            "education_level_id": env.ids["puc1_id"],
            "board_id": env.ids["cbse_id"],
            "stream_id": env.ids["sci_stream_id"],
            "selected_subjects": ["Physics", "Mathematics"],
        },
    )
    assert ok_puc.status_code == 200
    assert ok_puc.json()["data"]["experience_group"] == "puc"


def test_education_catalog_and_resource_filtering_and_bookmarks(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    admin_headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}
    student_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}

    # Public catalog
    cat = c.get("/api/v1/education/catalog")
    assert cat.status_code == 200
    assert len(cat.json()["data"]["levels"]) == 4

    # Subjects filtered by PUC Science vs Class 4
    puc_subjects = c.get(f"/api/v1/education/subjects?education_level_id={env.ids['puc1_id']}")
    assert puc_subjects.status_code == 200
    assert [s["name"] for s in puc_subjects.json()["data"]] == ["Physics"]

    # Admin creates one draft resource and one published resource
    draft_res = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "Draft Secret Notes",
            "education_level_id": env.ids["class4_id"],
            "resource_type": "pdf_note",
            "publication_status": "draft",
        },
    )
    assert draft_res.status_code == 201
    draft_id = draft_res.json()["data"]["id"]

    pub_res = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "Fractions Fun Lesson",
            "education_level_id": env.ids["class4_id"],
            "subject_id": env.ids["subj_math_id"],
            "chapter_id": env.ids["chap1_id"],
            "resource_type": "text_lesson",
            "content_body": "A fraction represents part of a whole.",
            "publication_status": "published",
        },
    )
    assert pub_res.status_code == 201
    pub_id = pub_res.json()["data"]["id"]

    # Student sees ONLY published resource and cannot fetch draft directly
    listed = c.get("/api/v1/resources?q=Fractions", headers=student_headers)
    assert listed.status_code == 200
    assert len(listed.json()["items"]) == 1
    assert listed.json()["items"][0]["id"] == pub_id

    assert c.get(f"/api/v1/resources/{draft_id}", headers=student_headers).status_code == 404

    # Bookmark published resource works
    bm = c.post(f"/api/v1/resources/{pub_id}/bookmark", headers=student_headers)
    assert bm.status_code == 201
    assert len(c.get("/api/v1/resources/bookmarks/me", headers=student_headers).json()["data"]) == 1

    del_bm = c.delete(f"/api/v1/resources/{pub_id}/bookmark", headers=student_headers)
    assert del_bm.status_code == 200


def test_storage_upload_validation_and_traversal_defense(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    admin_headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}

    # Disallowed executable extension -> 422
    bad_ext = c.post(
        "/api/v1/admin/resources/upload",
        headers=admin_headers,
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_ext.status_code == 422

    # Path traversal folder -> 422
    bad_folder = c.post(
        "/api/v1/admin/resources/upload",
        headers=admin_headers,
        data={"folder": "../../etc"},
        files={"file": ("notes.pdf", b"%PDF-1.4 content", "application/pdf")},
    )
    assert bad_folder.status_code == 422

    # Valid PDF upload succeeds
    ok_pdf = c.post(
        "/api/v1/admin/resources/upload",
        headers=admin_headers,
        data={"folder": "class4/math"},
        files={"file": ("fractions.pdf", b"%PDF-1.4 sample content", "application/pdf")},
    )
    assert ok_pdf.status_code == 201
    assert ok_pdf.json()["data"]["bucket"] == "learning-materials"


def test_unpublished_storage_materials_cannot_be_downloaded_by_students_or_parents(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    admin_headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}
    student_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}
    parent_headers = {"Authorization": f"Bearer {env.tokens['parent1']}"}

    for status_name in ("draft", "pending_review", "archived"):
        mat = c.post(
            "/api/v1/admin/resources",
            headers=admin_headers,
            json={
                "title": f"{status_name} PDF",
                "education_level_id": env.ids["class4_id"],
                "resource_type": "pdf_note",
                "storage_bucket": "learning-materials",
                "storage_path": f"class4/{status_name}.pdf",
                "publication_status": status_name,
            },
        )
        assert mat.status_code == 201
        mat_id = mat.json()["data"]["id"]

        # Students and parents must NOT receive signed download URLs for unpublished materials
        assert c.get(f"/api/v1/resources/{mat_id}/download-url", headers=student_headers).status_code == 404
        assert c.get(f"/api/v1/resources/{mat_id}/download-url", headers=parent_headers).status_code == 404

        # Admin retains download access
        admin_dl = c.get(f"/api/v1/resources/{mat_id}/download-url", headers=admin_headers)
        assert admin_dl.status_code == 200
        assert "signed_url" in admin_dl.json()["data"]

    # Publishing a draft immediately permits authenticated student download URL
    draft = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "To Publish PDF",
            "education_level_id": env.ids["class4_id"],
            "resource_type": "pdf_note",
            "storage_bucket": "learning-materials",
            "storage_path": "class4/to-publish.pdf",
            "publication_status": "draft",
        },
    )
    draft_id = draft.json()["data"]["id"]
    assert c.get(f"/api/v1/resources/{draft_id}/download-url", headers=student_headers).status_code == 404

    pub = c.patch(
        f"/api/v1/admin/resources/{draft_id}/approval",
        headers=admin_headers,
        json={"publication_status": "published"},
    )
    assert pub.status_code == 200
    assert c.get(f"/api/v1/resources/{draft_id}/download-url", headers=student_headers).status_code == 200
