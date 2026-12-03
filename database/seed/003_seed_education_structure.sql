-- ============================================================================
-- ANVIKSHA - 003_seed_education_structure.sql
-- Idempotent seed script for Education Levels, Boards, Streams, Categories,
-- and baseline Subjects/Moderation settings.
-- Does NOT fabricate third-party resource URLs.
-- ============================================================================

-- 1. Education Levels (Nursery to 2nd PUC)
INSERT INTO public.education_levels (code, name, experience_group, sort_order, age_range, description)
VALUES
    ('NURSERY', 'Nursery', 'nursery_to_5', 1, '3-4', 'Early childhood discovery: phonics, shapes, rhymes, and stories'),
    ('LKG', 'LKG', 'nursery_to_5', 2, '4-5', 'Lower Kindergarten foundational literacy and numbers'),
    ('UKG', 'UKG', 'nursery_to_5', 3, '5-6', 'Upper Kindergarten phonics, counting, and early concepts'),
    ('CLASS_1', 'Class 1', 'nursery_to_5', 4, '6-7', 'Primary foundation in reading, basic math, and nature'),
    ('CLASS_2', 'Class 2', 'nursery_to_5', 5, '7-8', 'Primary literacy, arithmetic, and environmental awareness'),
    ('CLASS_3', 'Class 3', 'nursery_to_5', 6, '8-9', 'Primary math, reading comprehension, and basic science'),
    ('CLASS_4', 'Class 4', 'nursery_to_5', 7, '9-10', 'Upper primary core concepts and interactive quizzes'),
    ('CLASS_5', 'Class 5', 'nursery_to_5', 8, '10-11', 'Bridge to middle school foundations'),
    ('CLASS_6', 'Class 6', 'classes_6_to_10', 9, '11-12', 'Subject-wise middle school learning and chapter notes'),
    ('CLASS_7', 'Class 7', 'classes_6_to_10', 10, '12-13', 'Middle school structured subjects, assignments, and revision'),
    ('CLASS_8', 'Class 8', 'classes_6_to_10', 11, '13-14', 'Pre-secondary science, math, and social science'),
    ('CLASS_9', 'Class 9', 'classes_6_to_10', 12, '14-15', 'Secondary board foundation, mock exams, and topic mastery'),
    ('CLASS_10', 'Class 10', 'classes_6_to_10', 13, '15-16', 'Board exam preparation, revision, and mock examinations'),
    ('PUC_1', '1st PUC', 'puc', 14, '16-17', 'Pre-University Year 1 across Science, Commerce, and Arts'),
    ('PUC_2', '2nd PUC', 'puc', 15, '17-18', 'Pre-University Year 2 board preparation across streams')
ON CONFLICT (code) DO UPDATE
SET
    name = EXCLUDED.name,
    experience_group = EXCLUDED.experience_group,
    sort_order = EXCLUDED.sort_order,
    age_range = EXCLUDED.age_range,
    description = EXCLUDED.description;

-- 2. Education Boards
INSERT INTO public.education_boards (code, name, description)
VALUES
    ('KARNATAKA_STATE', 'Karnataka State Board', 'Department of School Education / Pre-University Education Karnataka'),
    ('CBSE', 'CBSE', 'Central Board of Secondary Education'),
    ('ICSE', 'ICSE', 'Council for the Indian School Certificate Examinations'),
    ('OTHER', 'Other / Not specified', 'General or custom curriculum board')
ON CONFLICT (code) DO UPDATE
SET
    name = EXCLUDED.name,
    description = EXCLUDED.description;

-- 3. Academic Streams (for PUC)
INSERT INTO public.academic_streams (code, name, description)
VALUES
    ('SCIENCE', 'Science', 'Physics, Chemistry, Mathematics, Biology, Computer Science'),
    ('COMMERCE', 'Commerce', 'Accountancy, Business Studies, Economics, Statistics'),
    ('ARTS', 'Arts / Humanities', 'History, Political Science, Sociology, Psychology, Languages')
ON CONFLICT (code) DO UPDATE
SET
    name = EXCLUDED.name,
    description = EXCLUDED.description;

-- 4. Resource Categories
INSERT INTO public.resource_categories (code, name, experience_group, description, sort_order)
VALUES
    ('PHONICS', 'Phonics', 'nursery_to_5', 'Letter sounds and early reading modules', 1),
    ('NUMBERS', 'Numbers & Counting', 'nursery_to_5', 'Number recognition, counting, and basic math', 2),
    ('STORIES', 'Stories', 'nursery_to_5', 'Illustrated and audio stories for young learners', 3),
    ('RHYMES', 'Rhymes', 'nursery_to_5', 'Age-appropriate rhymes and sing-alongs', 4),
    ('GAMES', 'Learning Games', 'nursery_to_5', 'Interactive playful learning exercises', 5),
    ('CHAPTER_NOTES', 'Chapter Notes', 'classes_6_to_10', 'Structured chapter explanations and summaries', 6),
    ('REVISION', 'Revision', 'classes_6_to_10', 'Quick revision guides and formula sheets', 7),
    ('MOCK_EXAMS', 'Mock Examinations', 'classes_6_to_10', 'Timed exam practice sets', 8),
    ('ASSIGNMENTS', 'Assignments', 'classes_6_to_10', 'Practice worksheets and assignments', 9),
    ('PUC_RESOURCES', 'PUC Stream Notes', 'puc', 'Stream-specific detailed notes and exam prep', 10)
ON CONFLICT (code) DO UPDATE
SET
    name = EXCLUDED.name,
    experience_group = EXCLUDED.experience_group,
    description = EXCLUDED.description,
    sort_order = EXCLUDED.sort_order;

-- 5. Representative Core Subjects across all three educational experiences
INSERT INTO public.subjects (code, name, description, education_level_id, board_id, stream_id, icon_name, sort_order)
SELECT 'NUR_PHONICS', 'Phonics & Sounds', 'Foundational alphabet sounds and rhymes', el.id, eb.id, NULL, 'sparkles', 1
FROM public.education_levels el, public.education_boards eb
WHERE el.code = 'NURSERY' AND eb.code = 'KARNATAKA_STATE'
ON CONFLICT ON CONSTRAINT subjects_unique_level_board_stream_code DO NOTHING;

INSERT INTO public.subjects (code, name, description, education_level_id, board_id, stream_id, icon_name, sort_order)
SELECT 'NUR_NUMBERS', 'Numbers & Shapes', 'Counting, colors, and patterns', el.id, eb.id, NULL, 'calculator', 2
FROM public.education_levels el, public.education_boards eb
WHERE el.code = 'NURSERY' AND eb.code = 'KARNATAKA_STATE'
ON CONFLICT ON CONSTRAINT subjects_unique_level_board_stream_code DO NOTHING;

INSERT INTO public.subjects (code, name, description, education_level_id, board_id, stream_id, icon_name, sort_order)
SELECT 'C4_MATH', 'Mathematics', 'Primary arithmetic, fractions, and geometry basics', el.id, eb.id, NULL, 'calculator', 1
FROM public.education_levels el, public.education_boards eb
WHERE el.code = 'CLASS_4' AND eb.code = 'CBSE'
ON CONFLICT ON CONSTRAINT subjects_unique_level_board_stream_code DO NOTHING;

INSERT INTO public.subjects (code, name, description, education_level_id, board_id, stream_id, icon_name, sort_order)
SELECT 'C8_SCIENCE', 'Science', 'Middle school physics, chemistry, and biology concepts', el.id, eb.id, NULL, 'flask', 1
FROM public.education_levels el, public.education_boards eb
WHERE el.code = 'CLASS_8' AND eb.code = 'CBSE'
ON CONFLICT ON CONSTRAINT subjects_unique_level_board_stream_code DO NOTHING;

INSERT INTO public.subjects (code, name, description, education_level_id, board_id, stream_id, icon_name, sort_order)
SELECT 'C10_MATH', 'Mathematics', 'High school algebra, trigonometry, and coordinate geometry', el.id, eb.id, NULL, 'calculator', 1
FROM public.education_levels el, public.education_boards eb
WHERE el.code = 'CLASS_10' AND eb.code = 'KARNATAKA_STATE'
ON CONFLICT ON CONSTRAINT subjects_unique_level_board_stream_code DO NOTHING;

INSERT INTO public.subjects (code, name, description, education_level_id, board_id, stream_id, icon_name, sort_order)
SELECT 'PUC1_PHYSICS', 'Physics', '1st PUC Science mechanics, waves, and thermodynamics', el.id, eb.id, st.id, 'atom', 1
FROM public.education_levels el, public.education_boards eb, public.academic_streams st
WHERE el.code = 'PUC_1' AND eb.code = 'KARNATAKA_STATE' AND st.code = 'SCIENCE'
ON CONFLICT ON CONSTRAINT subjects_unique_level_board_stream_code DO NOTHING;

INSERT INTO public.subjects (code, name, description, education_level_id, board_id, stream_id, icon_name, sort_order)
SELECT 'PUC2_ACCOUNTANCY', 'Accountancy', '2nd PUC Commerce financial statements and partnership accounts', el.id, eb.id, st.id, 'book', 1
FROM public.education_levels el, public.education_boards eb, public.academic_streams st
WHERE el.code = 'PUC_2' AND eb.code = 'KARNATAKA_STATE' AND st.code = 'COMMERCE'
ON CONFLICT ON CONSTRAINT subjects_unique_level_board_stream_code DO NOTHING;

INSERT INTO public.subjects (code, name, description, education_level_id, board_id, stream_id, icon_name, sort_order)
SELECT 'PUC1_HISTORY', 'History', '1st PUC Arts world and Indian historical foundations', el.id, eb.id, st.id, 'landmark', 1
FROM public.education_levels el, public.education_boards eb, public.academic_streams st
WHERE el.code = 'PUC_1' AND eb.code = 'KARNATAKA_STATE' AND st.code = 'ARTS'
ON CONFLICT ON CONSTRAINT subjects_unique_level_board_stream_code DO NOTHING;

-- 6. Default Platform Moderation Settings
INSERT INTO public.platform_moderation_settings (setting_key, setting_value, description)
VALUES
    (
        'ai_child_safety',
        '{"strict_young_learner_filter": true, "voice_learning_enabled_nursery_to_5": true, "max_prompt_length": 1500}'::jsonb,
        'Safety defaults for ANVIKSHA AI Tutor across age groups'
    ),
    (
        'resource_approval_policy',
        '{"require_admin_approval": true, "allow_external_links_only_from_verified_sources": true}'::jsonb,
        'Content moderation and approval policy for educational resources'
    )
ON CONFLICT (setting_key) DO NOTHING;
