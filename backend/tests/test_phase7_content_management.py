"""Phase 7 comprehensive tests for Education Catalog, Learning Resources, Search, Bookmarks, Storage Signed URLs, and Admin Content Management."""

import uuid


def test_education_catalog_hierarchy_filters_and_pagination(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    admin_headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}

    # Verify levels across experience groups and pagination
    n5 = c.get("/api/v1/education/levels?experience_group=nursery_to_5")
    assert n5.status_code == 200
    assert [lvl["code"] for lvl in n5.json()["data"]] == ["NURSERY", "CLASS_4"]

    c6_10 = c.get("/api/v1/education/levels?experience_group=classes_6_to_10")
    assert c6_10.status_code == 200
    assert [lvl["code"] for lvl in c6_10.json()["data"]] == ["CLASS_8"]

    puc = c.get("/api/v1/education/levels?experience_group=puc")
    assert puc.status_code == 200
    assert [lvl["code"] for lvl in puc.json()["data"]] == ["PUC_1"]

    paged_levels = c.get("/api/v1/education/levels?page=1&page_size=2")
    assert paged_levels.status_code == 200
    assert len(paged_levels.json()["data"]) == 2

    # Boards & streams
    boards = c.get("/api/v1/education/boards")
    assert boards.status_code == 200
    assert len(boards.json()["data"]) == 1

    streams = c.get("/api/v1/education/streams")
    assert streams.status_code == 200
    assert streams.json()["data"][0]["code"] == "SCIENCE"

    # Admin creates published & draft courses; public callers only see published courses
    pub_course = c.post(
        "/api/v1/admin/education/courses",
        headers=admin_headers,
        json={
            "title": "PUC Science Physics Track",
            "slug": "puc-science-physics",
            "education_level_id": env.ids["puc1_id"],
            "board_id": env.ids["cbse_id"],
            "stream_id": env.ids["sci_stream_id"],
            "language": "en",
            "publication_status": "published",
        },
    )
    assert pub_course.status_code == 201
    pub_course_id = pub_course.json()["data"]["id"]

    draft_course = c.post(
        "/api/v1/admin/education/courses",
        headers=admin_headers,
        json={
            "title": "Internal Draft Course",
            "slug": "internal-draft-course",
            "education_level_id": env.ids["class4_id"],
            "publication_status": "draft",
        },
    )
    assert draft_course.status_code == 201

    courses = c.get("/api/v1/education/courses?experience_group=puc&q=Physics")
    assert courses.status_code == 200
    assert len(courses.json()["data"]) == 1
    assert courses.json()["data"][0]["id"] == pub_course_id

    # Subjects filtered by experience_group and search query
    n5_subjects = c.get("/api/v1/education/subjects?experience_group=nursery_to_5&q=Math")
    assert n5_subjects.status_code == 200
    assert [s["name"] for s in n5_subjects.json()["data"]] == ["Mathematics"]

    # Create extra subject linked to course_id and test course filter
    course_subj = c.post(
        "/api/v1/admin/education/subjects",
        headers=admin_headers,
        json={
            "code": "PUC1_KINEMATICS",
            "name": "Mechanics",
            "education_level_id": env.ids["puc1_id"],
            "board_id": env.ids["cbse_id"],
            "stream_id": env.ids["sci_stream_id"],
            "course_id": pub_course_id,
        },
    )
    assert course_subj.status_code == 201
    by_course = c.get(f"/api/v1/education/subjects?course_id={pub_course_id}")
    assert by_course.status_code == 200
    assert [s["code"] for s in by_course.json()["data"]] == ["PUC1_KINEMATICS"]

    # Chapters & Topics retrieval + difficulty filtering + missing/inactive IDs
    chaps = c.get(f"/api/v1/education/subjects/{env.ids['subj_math_id']}/chapters")
    assert chaps.status_code == 200
    assert chaps.json()["data"][0]["title"] == "Fractions"

    topics = c.get(f"/api/v1/education/chapters/{env.ids['chap1_id']}/topics?difficulty_level=beginner&q=Equivalent")
    assert topics.status_code == 200
    assert len(topics.json()["data"]) == 1

    topics_adv = c.get(f"/api/v1/education/chapters/{env.ids['chap1_id']}/topics?difficulty_level=advanced")
    assert topics_adv.status_code == 200
    assert topics_adv.json()["data"] == []

    # Inactive subject hidden from non-admin chapter listing
    inactive_subj_id = str(uuid.uuid4())
    env.manager.db["subjects"].append(
        {
            "id": inactive_subj_id,
            "code": "INACTIVE_SUBJ",
            "name": "Archived Subject",
            "education_level_id": env.ids["class4_id"],
            "is_active": False,
        }
    )
    assert c.get(f"/api/v1/education/subjects/{inactive_subj_id}/chapters").status_code == 404

    missing_id = str(uuid.uuid4())
    assert c.get(f"/api/v1/education/subjects/{missing_id}/chapters").status_code == 404
    assert c.get(f"/api/v1/education/chapters/{missing_id}/topics").status_code == 404
    assert c.get("/api/v1/education/subjects/not-a-uuid/chapters").status_code == 422


def test_resource_search_filters_pagination_and_storage_path_redaction(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    admin_headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}
    student_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}
    parent_headers = {"Authorization": f"Bearer {env.tokens['parent1']}"}

    # Seed published materials across experience groups and resource types
    r1 = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "Class 4 Fractions PDF Notes",
            "education_level_id": env.ids["class4_id"],
            "board_id": env.ids["cbse_id"],
            "subject_id": env.ids["subj_math_id"],
            "chapter_id": env.ids["chap1_id"],
            "topic_id": env.ids["topic1_id"],
            "category_id": env.ids["cat_phonics_id"],
            "resource_type": "pdf_note",
            "storage_bucket": "learning-materials",
            "storage_path": "class4/math/fractions_notes.pdf",
            "publication_status": "published",
        },
    )
    assert r1.status_code == 201
    r1_id = r1.json()["data"]["id"]
    # Admin sees storage_path and has_downloadable_file=True
    assert r1.json()["data"]["storage_path"] == "class4/math/fractions_notes.pdf"
    assert r1.json()["data"]["has_downloadable_file"] is True

    r2 = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "PUC Physics Kinematics Video",
            "education_level_id": env.ids["puc1_id"],
            "board_id": env.ids["cbse_id"],
            "stream_id": env.ids["sci_stream_id"],
            "subject_id": env.ids["subj_phy_id"],
            "resource_type": "video",
            "external_url": "https://example.org/videos/kinematics",
            "publication_status": "published",
        },
    )
    assert r2.status_code == 201
    r2_id = r2.json()["data"]["id"]

    r3_draft = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "Unpublished Draft Quiz",
            "education_level_id": env.ids["class4_id"],
            "resource_type": "practice_questions",
            "publication_status": "draft",
        },
    )
    assert r3_draft.status_code == 201
    r3_id = r3_draft.json()["data"]["id"]

    # Search endpoint works for anon, student, and parent; unpublished draft stays excluded
    s_search = c.get("/api/v1/resources/search?q=Fractions&resource_type=pdf_note", headers=student_headers)
    assert s_search.status_code == 200
    assert s_search.json()["meta"]["total"] == 1
    item = s_search.json()["items"][0]
    assert item["id"] == r1_id
    # Non-admin responses redact private storage_bucket / storage_path while signaling file availability
    assert item["has_downloadable_file"] is True
    assert item["storage_bucket"] is None
    assert item["storage_path"] is None

    # Stream & experience_group filters
    puc_search = c.get(
        f"/api/v1/resources/search?experience_group=puc&stream_id={env.ids['sci_stream_id']}",
        headers=parent_headers,
    )
    assert puc_search.status_code == 200
    assert [m["id"] for m in puc_search.json()["items"]] == [r2_id]

    # Detail endpoint redacts private storage path for student & parent, returns 404 for draft
    detail_student = c.get(f"/api/v1/resources/{r1_id}", headers=student_headers)
    assert detail_student.status_code == 200
    assert detail_student.json()["data"]["has_downloadable_file"] is True
    assert detail_student.json()["data"]["storage_path"] is None

    assert c.get(f"/api/v1/resources/{r3_id}", headers=student_headers).status_code == 404
    assert c.get(f"/api/v1/resources/{r3_id}", headers=parent_headers).status_code == 404
    assert c.get(f"/api/v1/resources/{uuid.uuid4()}").status_code == 404

    # Pagination
    paged = c.get("/api/v1/resources?page=1&page_size=1")
    assert paged.status_code == 200
    assert len(paged.json()["items"]) == 1
    assert paged.json()["meta"]["total"] == 2

    # Signed download URL security checks
    assert c.get(f"/api/v1/resources/{r1_id}/download-url").status_code == 401
    dl_student = c.get(f"/api/v1/resources/{r1_id}/download-url?expires_in=600", headers=student_headers)
    assert dl_student.status_code == 200
    assert dl_student.json()["data"]["expires_in_seconds"] == 600
    assert "signed_url" in dl_student.json()["data"]

    dl_parent = c.get(f"/api/v1/resources/{r1_id}/download-url", headers=parent_headers)
    assert dl_parent.status_code == 200

    # Resource without an attached Storage file returns 404 on download-url
    assert c.get(f"/api/v1/resources/{r2_id}/download-url", headers=student_headers).status_code == 404
    assert c.get(f"/api/v1/resources/{r1_id}/download-url?expires_in=99999", headers=student_headers).status_code == 422


def test_bookmark_isolation_and_parent_access_controls(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    admin_headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}
    s1_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}
    s2_headers = {"Authorization": f"Bearer {env.tokens['student2']}"}
    parent_headers = {"Authorization": f"Bearer {env.tokens['parent1']}"}

    pub_mat = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "Public Study Sheet",
            "education_level_id": env.ids["class4_id"],
            "resource_type": "text_lesson",
            "publication_status": "published",
        },
    ).json()["data"]
    draft_mat = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "Draft Study Sheet",
            "education_level_id": env.ids["class4_id"],
            "resource_type": "text_lesson",
            "publication_status": "draft",
        },
    ).json()["data"]

    # Bookmarking unpublished or missing resources is denied (404)
    assert c.post(f"/api/v1/resources/{draft_mat['id']}/bookmark", headers=s1_headers).status_code == 404
    assert c.post(f"/api/v1/resources/{uuid.uuid4()}/bookmark", headers=s1_headers).status_code == 404

    # Student 1 bookmarks public resource; Student 2 cannot see or delete Student 1's bookmark
    bm = c.post(f"/api/v1/resources/{pub_mat['id']}/bookmark", headers=s1_headers)
    assert bm.status_code == 201
    # Repeated bookmark is idempotent
    bm_dup = c.post(f"/api/v1/resources/{pub_mat['id']}/bookmark", headers=s1_headers)
    assert bm_dup.status_code == 201

    assert len(c.get("/api/v1/resources/bookmarks/me", headers=s1_headers).json()["data"]) == 1
    assert c.get("/api/v1/resources/bookmarks/me", headers=s2_headers).json()["data"] == []
    assert c.delete(f"/api/v1/resources/{pub_mat['id']}/bookmark", headers=s2_headers).status_code == 404

    # Unlinked parent cannot access student's progress dashboard (remains strictly verified)
    assert c.get(f"/api/v1/parents/children/{env.ids['student1_id']}/progress", headers=parent_headers).status_code == 403


def test_admin_content_management_categories_associate_publish_unpublish_archive(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    admin_headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}
    student_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}
    parent_headers = {"Authorization": f"Bearer {env.tokens['parent1']}"}

    # Non-admins cannot call admin content/category endpoints
    for hdrs in (student_headers, parent_headers):
        assert c.post("/api/v1/admin/resource-categories", headers=hdrs, json={"code": "X", "name": "X"}).status_code == 403
        assert c.post(
            "/api/v1/admin/resources",
            headers=hdrs,
            json={"title": "Blocked", "education_level_id": env.ids["class4_id"], "resource_type": "pdf_note"},
        ).status_code == 403

    # Manage resource categories (list, create, duplicate check, update, public check, delete)
    cat = c.post(
        "/api/v1/admin/resource-categories",
        headers=admin_headers,
        json={
            "code": "REVISION_PACK",
            "name": "Revision Packs",
            "experience_group": "classes_6_to_10",
            "description": "Board revision summaries",
            "sort_order": 5,
        },
    )
    assert cat.status_code == 201
    cat_id = cat.json()["data"]["id"]

    dup_cat = c.post(
        "/api/v1/admin/resource-categories",
        headers=admin_headers,
        json={"code": "revision_pack", "name": "Other Name"},
    )
    assert dup_cat.status_code == 409

    upd_cat = c.patch(
        f"/api/v1/admin/resource-categories/{cat_id}",
        headers=admin_headers,
        json={"name": "Board Revision Packs", "sort_order": 3},
    )
    assert upd_cat.status_code == 200
    assert upd_cat.json()["data"]["name"] == "Board Revision Packs"

    pub_cats = c.get("/api/v1/resources/categories?experience_group=classes_6_to_10")
    assert pub_cats.status_code == 200
    assert [item["id"] for item in pub_cats.json()["data"]] == [cat_id]

    # Invalid foreign key association or traversal storage_path rejected -> 422
    bad_ref = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "Bad Subject Ref",
            "education_level_id": env.ids["class4_id"],
            "subject_id": str(uuid.uuid4()),
            "resource_type": "pdf_note",
        },
    )
    assert bad_ref.status_code == 422

    bad_path = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "Traversal Path",
            "education_level_id": env.ids["class4_id"],
            "resource_type": "pdf_note",
            "storage_path": "../secret.pdf",
        },
    )
    assert bad_path.status_code == 422

    # Upload file via existing storage endpoint -> create draft -> inspect via admin -> associate subject/chapter/topic
    up = c.post(
        "/api/v1/admin/resources/upload",
        headers=admin_headers,
        data={"folder": "class4/math"},
        files={"file": ("practice.pdf", b"%PDF-1.4 quiz practice", "application/pdf")},
    )
    assert up.status_code == 201
    uploaded_path = up.json()["data"]["path"]

    created = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "Practice Worksheet",
            "education_level_id": env.ids["class4_id"],
            "resource_type": "practice_questions",
            "storage_bucket": up.json()["data"]["bucket"],
            "storage_path": uploaded_path,
            "publication_status": "draft",
        },
    )
    assert created.status_code == 201
    mat_id = created.json()["data"]["id"]

    # Admin can filter /admin/resources and inspect draft details including storage_path; student cannot
    admin_list = c.get("/api/v1/admin/resources?publication_status=draft&resource_type=practice_questions", headers=admin_headers)
    assert admin_list.status_code == 200
    assert len(admin_list.json()["items"]) == 1

    admin_get = c.get(f"/api/v1/admin/resources/{mat_id}", headers=admin_headers)
    assert admin_get.status_code == 200
    assert admin_get.json()["data"]["storage_path"] == uploaded_path
    assert c.get(f"/api/v1/resources/{mat_id}", headers=student_headers).status_code == 404

    # Associate resource with subject, chapter, topic, category via PATCH /admin/resources/{id}
    patched = c.patch(
        f"/api/v1/admin/resources/{mat_id}",
        headers=admin_headers,
        json={
            "title": "Fractions Practice Worksheet v2",
            "subject_id": env.ids["subj_math_id"],
            "chapter_id": env.ids["chap1_id"],
            "topic_id": env.ids["topic1_id"],
            "category_id": cat_id,
            "duration_seconds": 600,
        },
    )
    assert patched.status_code == 200
    assert patched.json()["data"]["topic_id"] == env.ids["topic1_id"]
    assert patched.json()["data"]["category_id"] == cat_id

    # Publish -> visible to student; Unpublish -> hidden again; Archive -> archived & hidden; Delete
    pub = c.patch(f"/api/v1/admin/resources/{mat_id}/publish", headers=admin_headers)
    assert pub.status_code == 200
    assert pub.json()["data"]["publication_status"] == "published"
    assert c.get(f"/api/v1/resources/{mat_id}", headers=student_headers).status_code == 200

    unpub = c.patch(f"/api/v1/admin/resources/{mat_id}/unpublish", headers=admin_headers)
    assert unpub.status_code == 200
    assert unpub.json()["data"]["publication_status"] == "draft"
    assert c.get(f"/api/v1/resources/{mat_id}", headers=student_headers).status_code == 404

    arch = c.patch(f"/api/v1/admin/resources/{mat_id}/archive", headers=admin_headers)
    assert arch.status_code == 200
    assert arch.json()["data"]["publication_status"] == "archived"
    assert c.get(f"/api/v1/resources/{mat_id}", headers=student_headers).status_code == 404

    # Admin delete resource and category
    assert c.delete(f"/api/v1/admin/resources/{mat_id}", headers=admin_headers).status_code == 200
    assert c.get(f"/api/v1/admin/resources/{mat_id}", headers=admin_headers).status_code == 404
    assert c.delete(f"/api/v1/admin/resource-categories/{cat_id}", headers=admin_headers).status_code == 200


def test_openapi_includes_phase7_routes_and_existing_health_routes(fake_db_and_client):
    c = fake_db_and_client.client

    assert c.get("/").status_code == 200
    assert c.get("/health").status_code == 200

    schema = c.get("/openapi.json")
    assert schema.status_code == 200
    paths = schema.json()["paths"]

    for expected in (
        "/api/v1/education/levels",
        "/api/v1/education/boards",
        "/api/v1/education/streams",
        "/api/v1/education/courses",
        "/api/v1/education/subjects",
        "/api/v1/education/subjects/{subject_id}/chapters",
        "/api/v1/education/chapters/{chapter_id}/topics",
        "/api/v1/resources",
        "/api/v1/resources/search",
        "/api/v1/resources/categories",
        "/api/v1/resources/bookmarks/me",
        "/api/v1/resources/{material_id}",
        "/api/v1/resources/{material_id}/bookmark",
        "/api/v1/resources/{material_id}/download-url",
        "/api/v1/admin/resource-categories",
        "/api/v1/admin/resource-categories/{category_id}",
        "/api/v1/admin/resources",
        "/api/v1/admin/resources/{material_id}",
        "/api/v1/admin/resources/{material_id}/publish",
        "/api/v1/admin/resources/{material_id}/unpublish",
        "/api/v1/admin/resources/{material_id}/archive",
        "/api/v1/admin/resources/upload",
    ):
        assert expected in paths, f"Missing OpenAPI route: {expected}"
