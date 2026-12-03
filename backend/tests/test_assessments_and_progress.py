"""Assessment, answer-key protection, server-side grading, and learning progress tests."""


def test_quiz_answer_key_protection_grading_and_progress(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    admin_headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}
    student_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}
    student2_headers = {"Authorization": f"Bearer {env.tokens['student2']}"}

    # 1. Admin creates published Rapid Fire quiz
    ass_res = c.post(
        "/api/v1/admin/assessments",
        headers=admin_headers,
        json={
            "title": "Fractions Rapid Fire",
            "education_level_id": env.ids["class4_id"],
            "subject_id": env.ids["subj_math_id"],
            "topic_id": env.ids["topic1_id"],
            "quiz_level": "primary",
            "quiz_mode": "rapid_fire",
            "passing_score_percent": 60.0,
            "publication_status": "published",
        },
    )
    assert ass_res.status_code == 201
    assessment_id = ass_res.json()["data"]["id"]

    # 2. Admin adds 1 MCQ and 1 Fill-in-Blank question
    q1 = c.post(
        f"/api/v1/admin/assessments/{assessment_id}/questions",
        headers=admin_headers,
        json={
            "topic_id": env.ids["topic1_id"],
            "question_order": 1,
            "question_type": "mcq",
            "prompt": "Which fraction equals 1/2?",
            "explanation": "2 divided by 4 simplifies to 1/2.",
            "points": 2.0,
            "options": [
                {"option_order": 1, "option_text": "2/4", "is_correct": True},
                {"option_order": 2, "option_text": "3/4", "is_correct": False},
            ],
        },
    )
    assert q1.status_code == 201
    q1_data = q1.json()["data"]
    q1_id = q1_data["id"]
    correct_opt_id = [o["id"] for o in q1_data["options"] if o["is_correct"]][0]
    wrong_opt_id = [o["id"] for o in q1_data["options"] if not o["is_correct"]][0]

    q2 = c.post(
        f"/api/v1/admin/assessments/{assessment_id}/questions",
        headers=admin_headers,
        json={
            "topic_id": env.ids["topic1_id"],
            "question_order": 2,
            "question_type": "fill_blank",
            "prompt": "The top number of a fraction is called the ____.",
            "correct_answer_text": "numerator",
            "points": 2.0,
        },
    )
    assert q2.status_code == 201
    q2_id = q2.json()["data"]["id"]

    # 3. Student fetches questions -> answer keys MUST NOT appear
    q_public = c.get(f"/api/v1/assessments/{assessment_id}/questions", headers=student_headers)
    assert q_public.status_code == 200
    for q in q_public.json()["data"]:
        assert "correct_answer_text" not in q
        for opt in q["options"]:
            assert "is_correct" not in opt

    # 4. Student1 starts attempt
    start_res = c.post(f"/api/v1/assessments/{assessment_id}/start", headers=student_headers)
    assert start_res.status_code == 201
    result_id = start_res.json()["data"]["result_id"]

    # Student2 cannot hijack Student1's attempt
    hijack = c.post(
        f"/api/v1/assessments/{assessment_id}/submit",
        headers=student2_headers,
        json={
            "result_id": result_id,
            "answers": [{"question_id": q1_id, "selected_option_id": correct_opt_id}],
        },
    )
    assert hijack.status_code == 403

    # 5. Student1 submits wrong MCQ and wrong fill-blank -> 0% -> marks weak topic!
    submit_wrong = c.post(
        f"/api/v1/assessments/{assessment_id}/submit",
        headers=student_headers,
        json={
            "result_id": result_id,
            "time_taken_seconds": 35,
            "answers": [
                {"question_id": q1_id, "selected_option_id": wrong_opt_id},
                {"question_id": q2_id, "answer_text": "denominator"},
            ],
        },
    )
    assert submit_wrong.status_code == 200
    res_data = submit_wrong.json()["data"]
    assert res_data["score_percent"] == 0.0
    assert res_data["passed"] is False

    # Re-submitting same attempt rejected -> 409
    resub = c.post(
        f"/api/v1/assessments/{assessment_id}/submit",
        headers=student_headers,
        json={
            "result_id": result_id,
            "answers": [{"question_id": q1_id, "selected_option_id": correct_opt_id}],
        },
    )
    assert resub.status_code == 409

    # Weak topic & recommendation automatically created
    weak = c.get("/api/v1/progress/me/weak-topics", headers=student_headers)
    assert weak.status_code == 200
    assert len(weak.json()["data"]) == 1
    assert weak.json()["data"][0]["is_weak_topic"] is True

    # 6. Second attempt with all correct answers -> 100%, passed=True
    submit_ok = c.post(
        f"/api/v1/assessments/{assessment_id}/submit",
        headers=student_headers,
        json={
            "time_taken_seconds": 25,
            "answers": [
                {"question_id": q1_id, "selected_option_id": correct_opt_id},
                {"question_id": q2_id, "answer_text": " Numerator "},
            ],
        },
    )
    assert submit_ok.status_code == 200
    assert submit_ok.json()["data"]["score_percent"] == 100.0
    assert submit_ok.json()["data"]["passed"] is True

    # 7. Mark lesson complete and verify progress dashboard
    pub_mat = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "Fractions Video",
            "education_level_id": env.ids["class4_id"],
            "subject_id": env.ids["subj_math_id"],
            "resource_type": "video",
            "publication_status": "published",
        },
    )
    mat_id = pub_mat.json()["data"]["id"]

    prog_upd = c.post(
        f"/api/v1/progress/lessons/{mat_id}/complete",
        headers=student_headers,
        json={"status": "completed", "completion_percent": 100, "time_spent_seconds": 120},
    )
    assert prog_upd.status_code == 200

    dash = c.get("/api/v1/progress/me", headers=student_headers)
    assert dash.status_code == 200
    dash_data = dash.json()["data"]
    assert dash_data["completed_lessons_count"] == 1
    assert dash_data["total_assessments_completed"] == 2
    assert dash_data["average_quiz_score_percent"] == 50.0
