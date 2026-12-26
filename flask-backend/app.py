import os
import logging
import random
import pickle
import json
import urllib.request
import urllib.parse
import re
from functools import wraps
from flask import Flask, request, jsonify, session
from flask_cors import CORS
from flask_session import Session
import psycopg2
from psycopg2 import IntegrityError
from psycopg2.extras import RealDictCursor
import numpy as np
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.feature_extraction.text import TfidfVectorizer
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('FLASK_SECRET_KEY', 'default-dev-secret-key-change-in-env')

# Restrict CORS to authorized frontend origin
frontend_origin = os.getenv('FRONTEND_ORIGIN', 'http://localhost:3000')
CORS(app, origins=[frontend_origin], supports_credentials=True)

app.config["SESSION_PERMANENT"] = False
app.config["SESSION_TYPE"] = "filesystem"  # Stores session files on the server
Session(app)  

# Set up logging
logging.basicConfig(level=logging.INFO)

def get_db_connection():
    return psycopg2.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", 5432)),
        user=os.getenv("DB_USER", "postgres"),
        password=os.getenv("DB_PASSWORD", ""),
        dbname=os.getenv("DB_NAME", "LPR")
    )

def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({"message": "Unauthorized access!"}), 401
        return f(*args, **kwargs)
    return decorated_function

@app.route('/signup', methods=['POST'])
def signup():
    data = request.json or {}
    username = data.get('username')
    password = data.get('password')

    if not username or not password:
        return jsonify({"message": "Username and password are required."}), 400
    
    try:
        hashed_password = generate_password_hash(password)
        db = get_db_connection()
        cursor = db.cursor()
        cursor.execute("INSERT INTO users (username, password) VALUES (%s, %s)", (username, hashed_password))
        db.commit()
        return jsonify({"message": "User signed up successfully!"})
    except IntegrityError:
        return jsonify({"message": "Username already exists."}), 400
    except Exception as e:
        app.logger.error(f"Error during signup: {e}")
        return jsonify({"message": "An error occurred during signup."}), 500
    finally:
        if 'cursor' in locals() and cursor:
            cursor.close()
        if 'db' in locals() and db:
            db.close()

@app.route('/login', methods=['POST'])
def login():
    data = request.json or {}
    username = data.get('username')
    password = data.get('password')

    if not username or not password:
        return jsonify({"message": "Username and password are required."}), 400
    
    try:
        db = get_db_connection()
        cursor = db.cursor()
        cursor.execute("SELECT id, username, password FROM users WHERE username = %s", (username,))
        user = cursor.fetchone()

        if user:
            user_id, uname, stored_password = user
            is_valid = False
            # Check hashed password or legacy plaintext password fallback
            if stored_password.startswith(('scrypt:', 'pbkdf2:', 'argon2:')):
                is_valid = check_password_hash(stored_password, password)
            elif stored_password == password:
                is_valid = True
                # Migrate plaintext password to hashed format
                try:
                    new_hash = generate_password_hash(password)
                    cursor.execute("UPDATE users SET password = %s WHERE id = %s", (new_hash, user_id))
                    db.commit()
                except Exception as migration_err:
                    app.logger.warning(f"Password hash upgrade failed for user {user_id}: {migration_err}")

            if is_valid:
                session['user_id'] = user_id
                app.logger.info(f"User {username} logged in successfully with user_id: {user_id}")
                return jsonify({"message": "Login successful!", "user_id": user_id})
        
        return jsonify({"message": "Invalid credentials!"}), 401
    except Exception as e:
        app.logger.error(f"Error during login: {e}")
        return jsonify({"message": "An error occurred during login."}), 500
    finally:
        if 'cursor' in locals() and cursor:
            cursor.close()
        if 'db' in locals() and db:
            db.close()
    
@app.route('/get-user-data', methods=['GET'])
@login_required
def get_user_data():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({"error": "User not logged in"}), 401

    db = get_db_connection()
    cursor = db.cursor(cursor_factory=RealDictCursor)
    cursor.execute("SELECT * FROM students WHERE user_id = %s", (user_id,))
    user_data = cursor.fetchone()
    cursor.close()
    db.close()

    if not user_data:
        return jsonify({"error": "User data not found"}), 404

    return jsonify(dict(user_data))
    
@app.route('/get-results', methods=['GET'])
@login_required
def get_results():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({"error": "User not logged in"}), 401

    try:
        db = get_db_connection()
        cursor = db.cursor(cursor_factory=RealDictCursor)
        cursor.execute("SELECT * FROM results WHERE user_id = %s", (user_id,))
        results_data = cursor.fetchone()
        cursor.close()
        db.close()

        if not results_data:
            return jsonify({"results": None})

        return jsonify({"results": dict(results_data)})
    except Exception as e:
        app.logger.error(f"Error fetching results: {e}")
        return jsonify({"error": str(e)}), 500



@app.route('/submit-form', methods=['POST'])
@login_required
def submit_form():
    data = request.json
    user_id = session.get('user_id')  # Retrieve user_id from the session
    if not user_id:
        return jsonify({"error": "User not logged in"}), 401

    required_fields = ['student_number', 'first_name', 'last_name', 'level', 'program']
    if not all(data.get(field) for field in required_fields):
        return jsonify({'error': 'Missing required fields'}), 400

    try:
        db = get_db_connection()
        cursor = db.cursor()
        # Check if the user already exists
        cursor.execute("SELECT * FROM students WHERE user_id = %s", (user_id,))
        existing_user = cursor.fetchone()

        if existing_user:
            # Update existing user
            sql = """
            UPDATE students SET
                student_number = %s,
                first_name = %s,
                last_name = %s,
                level = %s,
                program = %s,
                preferred_learning_method = %s,
                preferred_study_time = %s,
                preferred_language = %s,
                challenging_subject_areas = %s,
                preferred_content_platforms = %s,
                topics_of_interest = %s,
                future_goals = %s,
                challenges = %s,
                suggestions = %s
            WHERE user_id = %s
            """
            values = (
                data['student_number'], data['first_name'], data['last_name'], data['level'], data['program'],
                ','.join(data.get('preferred_learning_methods', [])), ','.join(data.get('preferred_study_times', [])),
                ','.join(data.get('preferred_languages', [])), ','.join(data.get('challenging_subject_areas', [])),
                ','.join(data.get('preferred_content_platforms', [])), ','.join(data.get('topics_of_interest', [])),
                data.get('future_goals'), data.get('challenges'), data.get('suggestions'), user_id
            )
        else:
            # Insert new user
            sql = """
            INSERT INTO students (user_id, student_number, first_name, last_name, level, program, 
                preferred_learning_method, preferred_study_time, preferred_language, challenging_subject_areas, 
                preferred_content_platforms, topics_of_interest, future_goals, challenges, suggestions) 
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """
            values = (
                user_id, data['student_number'], data['first_name'], data['last_name'], data['level'], data['program'],
                ','.join(data.get('preferred_learning_methods', [])), ','.join(data.get('preferred_study_times', [])),
                ','.join(data.get('preferred_languages', [])), ','.join(data.get('challenging_subject_areas', [])),
                ','.join(data.get('preferred_content_platforms', [])), ','.join(data.get('topics_of_interest', [])),
                data.get('future_goals'), data.get('challenges'), data.get('suggestions')
            )

        cursor.execute(sql, values)
        db.commit()
        return jsonify({'message': 'Form submitted successfully'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        db.close()

# Load models and datasets
video_matrix = np.load('video_matrix.npy')
course_matrix = np.load('course_matrix.npy')
with open('tfidf_vectorizer.pkl', 'rb') as f:
    tfidf_vectorizer = pickle.load(f)

videos_df = pd.read_csv('course_recommendations_multilang.csv')
courses_df = pd.read_csv('synthetic_courses_dataset2.csv')

# Academic Subject Configuration & Remediation Grading
WEAK_GRADES = {'C+', 'C', 'C-', 'D+', 'D', 'E', 'F'}
STRONG_GRADES = {'A+', 'A', 'A-', 'B+', 'B', 'B-'}
WEAK_GRADES_WORST_FIRST = ['F', 'E', 'D', 'D+', 'C-', 'C', 'C+']

RESULT_SUBJECT_NAMES = {
    'programming_fundamentals': 'Programming Fundamentals',
    'data_structures_and_algorithms': 'Data Structures and Algorithms',
    'operating_systems': 'Operating Systems',
    'database_systems': 'Database Systems',
    'object_oriented_programming': 'Object-Oriented Programming',
    'advanced_software_engineering': 'Advanced Software Engineering',
    'artificial_intelligence': 'Artificial Intelligence',
    'network_security': 'Network Security',
    'basic_electronics': 'Basic Electronics',
    'circuit_analysis': 'Circuit Analysis',
    'microprocessor_systems': 'Microprocessor Systems',
    'digital_electronics': 'Digital Electronics',
    'embedded_systems_design': 'Embedded Systems Design',
    'power_electronics': 'Power Electronics',
    'foundations_of_industrial_management': 'Foundations of Industrial Management',
    'operations_management': 'Operations Management',
    'strategic_management': 'Strategic Management',
    'linear_algebra': 'Linear Algebra',
    'numerical_methods': 'Numerical Methods',
    'optimization_techniques': 'Optimization Techniques',
    'introduction_to_probability_and_statistics': 'Introduction to Probability and Statistics',
    'statistical_inference': 'Statistical Inference',
    'time_series_analysis': 'Time Series Analysis'
}

def clean_grade_value(val):
    if not val or pd.isna(val):
        return None
    s = str(val).strip()
    if ':' in s:
        s = s.split(':', 1)[1].strip()
    if s.lower() in ('none', 'nan', '', 'null'):
        return None
    return s.upper()

def pick_courses(ranked_items, weak_subjects, limit=10):
    """Share the places between weak subjects, lowest grade first.

    ranked_items: (weak subject name or None, course) pairs, best score first.
    Each weak subject takes its best remaining course in turn. Places left over
    (few or no weak subjects) go to the highest-scoring other courses.
    """
    unique_items = []
    seen_titles = set()
    for subject, item in ranked_items:
        if item['title'] not in seen_titles:
            seen_titles.add(item['title'])
            unique_items.append((subject, item))

    worst_first = sorted(weak_subjects, key=lambda s: WEAK_GRADES_WORST_FIRST.index(s[1]))
    queues = [[item for subject, item in unique_items if subject == name] for name, _ in worst_first]

    picked = []
    while len(picked) < limit and any(queues):
        for queue in queues:
            if queue and len(picked) < limit:
                picked.append(queue.pop(0))

    others = [item for subject, item in unique_items if subject is None]
    return picked + others[:limit - len(picked)]

def fetch_youtube_api_videos(query, language="English", max_results=5):
    """Optional YouTube Data API v3 integration with graceful fallback if key is missing or quota exceeded."""
    api_key = os.getenv("YOUTUBE_API_KEY", "")
    if not api_key:
        return []
    
    try:
        lang_code = "si" if language.lower() == "sinhala" else ("ta" if language.lower() == "tamil" else "en")
        search_query = f"{query} tutorial {language}" if language.lower() != "english" else f"{query} university lecture"
        encoded_q = urllib.parse.quote(search_query)
        url = f"https://www.googleapis.com/youtube/v3/search?part=snippet&q={encoded_q}&type=video&relevanceLanguage={lang_code}&maxResults={max_results}&key={api_key}"
        
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=3) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            items = data.get('items', [])
            yt_videos = []
            for item in items:
                vid_id = item['id'].get('videoId', '')
                snippet = item.get('snippet', {})
                if vid_id:
                    yt_videos.append({
                        "title": snippet.get('title', 'Video Tutorial'),
                        "description": snippet.get('description', 'Educational video tutorial from YouTube.'),
                        "link": f"https://www.youtube.com/watch?v={vid_id}",
                        "thumbnail": snippet.get('thumbnails', {}).get('high', {}).get('url', f"https://i.ytimg.com/vi/{vid_id}/hqdefault.jpg"),
                        "platform": "YouTube",
                        "level": "All Levels",
                        "language": language,
                        "rating": "4.8",
                        "match_reason": f"Live YouTube search for {query} in {language}",
                        "badge": "Live YouTube"
                    })
            return yt_videos
    except Exception as e:
        app.logger.warning(f"YouTube API call skipped or failed: {e}")
        return []

@app.route('/recommendations', methods=['POST'])
@login_required
def recommendations():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({"error": "User not logged in"}), 401

    db = get_db_connection()
    cursor = db.cursor(cursor_factory=RealDictCursor)
    cursor.execute("SELECT * FROM students WHERE user_id = %s", (user_id,))
    student_profile = cursor.fetchone()

    cursor.execute("SELECT * FROM results WHERE user_id = %s", (user_id,))
    student_results = cursor.fetchone()
    cursor.close()
    db.close()

    if not student_profile:
        return jsonify({"error": "Student profile not found"}), 404

    # 1. Parse student profile attributes
    pref_language = str(student_profile.get('preferred_language') or 'English')
    primary_lang = "Sinhala" if "sinhala" in pref_language.lower() else ("Tamil" if "tamil" in pref_language.lower() else "English")
    
    future_goals = str(student_profile.get('future_goals') or '')
    challenging_subjects = str(student_profile.get('challenging_subject_areas') or '')
    topics_of_interest = str(student_profile.get('topics_of_interest') or '')
    preferred_platforms = str(student_profile.get('preferred_content_platforms') or '')
    student_level = str(student_profile.get('level') or 'All Levels')

    # 2. Analyze Academic Results for Weaknesses & Strengths
    weak_subjects = []
    strong_subjects = []
    if student_results:
        for col_name, display_title in RESULT_SUBJECT_NAMES.items():
            raw_grade = student_results.get(col_name)
            grade = clean_grade_value(raw_grade)
            if grade:
                if grade in WEAK_GRADES:
                    weak_subjects.append((display_title, grade))
                elif grade in STRONG_GRADES:
                    strong_subjects.append((display_title, grade))

    weak_subject_names = [s[0] for s in weak_subjects]
    strong_subject_names = [s[0] for s in strong_subjects]

    # 3. Build rich multi-factor context string for TF-IDF
    context_tokens = [
        primary_lang,
        topics_of_interest,
        future_goals,
        challenging_subjects,
        preferred_platforms,
        " ".join(weak_subject_names * 2), # Double-weight weak subjects
        " ".join(strong_subject_names)
    ]
    student_search_text = " ".join([t for t in context_tokens if t.strip()])
    student_vector = tfidf_vectorizer.transform([student_search_text])

    # 4. Base Cosine Similarity
    base_course_scores = cosine_similarity(student_vector, course_matrix).flatten()
    base_video_scores = cosine_similarity(student_vector, video_matrix).flatten()

    # 5. Multi-Factor Scoring & Ranking for Courses
    course_scored_items = []
    for idx, row in courses_df.iterrows():
        score = float(base_course_scores[idx])
        course_name = str(row.get('Course', ''))
        platform = str(row.get('Platform', ''))
        row_level = str(row.get('Level', ''))
        
        reasons = []
        matched_weak_subject = None
        # Remediation Boost
        for weak_subj, gr in weak_subjects:
            if weak_subj.lower() in course_name.lower() or course_name.lower() in weak_subj.lower():
                score += 0.40
                matched_weak_subject = weak_subj
                reasons.append(f"Strengthens Grade ({gr}) in {weak_subj}")
                break

        # Future Goal / Interest Boost
        if future_goals and any(w.lower() in course_name.lower() or w.lower() in str(row.get('Title', '')).lower() for w in future_goals.split() if len(w) > 3):
            score += 0.25
            if not any("Career Goal" in r for r in reasons):
                reasons.append(f"Aligns with {future_goals}")

        if topics_of_interest and any(t.strip().lower() in course_name.lower() for t in topics_of_interest.split(',') if t.strip()):
            score += 0.20
            if not reasons:
                reasons.append(f"Matches Interest in {course_name}")

        # Platform Match Boost
        if platform.lower() in preferred_platforms.lower():
            score += 0.10

        match_badge = "Targeted Weakness" if any("Strengthens Grade" in r for r in reasons) else ("Career Goal Match" if any("Aligns with" in r for r in reasons) else "Curriculum Core")
        primary_reason = reasons[0] if reasons else f"Recommended for {course_name} curriculum mastery"

        course_scored_items.append((matched_weak_subject, {
            "index": idx,
            "score": score,
            "title": str(row.get('Title', f"Masterclass in {course_name}")),
            "description": str(row.get('Description', 'University level academic course module.')) if str(row.get('Description')) != 'nan' else 'University level academic course module.',
            "link": str(row.get('URLs', '#')),
            "thumbnail": str(row.get('Images', 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80')),
            "platform": platform or "Online Course",
            "level": row_level or "All Levels",
            "language": "English",
            "rating": str(row.get('Ratings', '4.7')),
            "duration": str(row.get('Duration', '20 hours')),
            "match_reason": primary_reason,
            "badge": match_badge
        }))

    # Sort courses by multi-factor score descending, then share the top 10 across weak subjects
    course_scored_items.sort(key=lambda x: x[1]['score'], reverse=True)
    final_courses = pick_courses(course_scored_items, weak_subjects)

    # 6. Multi-Factor Scoring & Ranking for Videos (with Language Prioritization)
    video_scored_items = []
    for idx, row in videos_df.iterrows():
        score = float(base_video_scores[idx])
        course_name = str(row.get('Course', ''))
        row_lang = str(row.get('Language', 'English'))
        row_level = str(row.get('Level', 'All Levels'))
        
        reasons = []
        # Language Priority
        if row_lang.lower() == primary_lang.lower():
            score += 0.50
            reasons.append(f"Preferred Language ({primary_lang})")
        elif primary_lang.lower() != 'english' and row_lang.lower() == 'english':
            score += 0.05
        
        # Remediation Boost
        for weak_subj, gr in weak_subjects:
            if weak_subj.lower() in course_name.lower() or course_name.lower() in weak_subj.lower():
                score += 0.40
                reasons.append(f"Remediates Grade {gr} in {weak_subj}")
                break

        # Goal & Interest Boost
        if future_goals and any(w.lower() in course_name.lower() or w.lower() in str(row.get('Title', '')).lower() for w in future_goals.split() if len(w) > 3):
            score += 0.20
            if not any("Career Goal" in r for r in reasons):
                reasons.append(f"Goal: {future_goals}")

        if topics_of_interest and any(t.strip().lower() in course_name.lower() for t in topics_of_interest.split(',') if t.strip()):
            score += 0.15

        match_badge = f"{primary_lang} Medium" if row_lang.lower() == primary_lang.lower() and primary_lang.lower() != 'english' else ("Targeted Weakness" if any("Remediates" in r for r in reasons) else "Top Video Lecture")
        primary_reason = " & ".join(reasons[:2]) if reasons else f"Comprehensive {course_name} video demonstration"

        video_scored_items.append({
            "index": idx,
            "score": score,
            "title": str(row.get('Title', f"{course_name} Video Lecture")),
            "description": str(row.get('Description', 'Structured video tutorial.')).strip()[:180] + "..." if str(row.get('Description')) != 'nan' else 'Structured video tutorial.',
            "link": str(row.get('URLs', '#')),
            "thumbnail": str(row.get('Images', 'https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?w=600&auto=format&fit=crop&q=80')),
            "platform": str(row.get('Platform', 'YouTube')),
            "level": row_level or "All Levels",
            "language": row_lang,
            "rating": "4.8",
            "duration": str(row.get('Duration', '45 min')),
            "match_reason": primary_reason,
            "badge": match_badge
        })

    video_scored_items.sort(key=lambda x: x['score'], reverse=True)
    
    # Check if we should fetch live YouTube videos if primary language is Sinhala / Tamil and needs more coverage
    live_yt_videos = []
    if len(weak_subject_names) > 0 and primary_lang.lower() in ('sinhala', 'tamil'):
        top_weak = weak_subject_names[0]
        live_yt_videos = fetch_youtube_api_videos(top_weak, language=primary_lang, max_results=3)

    final_videos = []
    seen_video_links = set()
    for yt_v in live_yt_videos:
        seen_video_links.add(yt_v['link'])
        final_videos.append(yt_v)

    for item in video_scored_items:
        if item['link'] not in seen_video_links:
            seen_video_links.add(item['link'])
            final_videos.append(item)
            if len(final_videos) == 10:
                break

    # Summary insight for the student
    focus_summary = {
        "primary_language": primary_lang,
        "future_goals": future_goals or "General Technical Proficiency",
        "weak_subjects": [f"{s[0]} ({s[1]})" for s in weak_subjects],
        "strong_subjects": [f"{s[0]} ({s[1]})" for s in strong_subjects],
        "remediation_count": len(weak_subjects)
    }

    return jsonify({
        "courses": final_courses,
        "videos": final_videos,
        "focus_summary": focus_summary
    })


@app.route('/submit-results', methods=['POST'])
@login_required
def submit_results():
    data = request.json
    user_id = session.get('user_id')  # Retrieve user_id from the session
    app.logger.debug(f"Retrieved user_id from session: {user_id}")  # Debugging statement
    if not user_id:
        return jsonify({"error": "User not logged in"}), 401

    try:
        db = get_db_connection()
        cursor = db.cursor()
        
        # Check if the user already has results
        cursor.execute("SELECT * FROM results WHERE user_id = %s", (user_id,))
        existing_results = cursor.fetchone()

        if existing_results:
            # Update existing results
            sql = """
            UPDATE results SET
                programming_fundamentals = %s,
                data_structures_and_algorithms = %s,
                operating_systems = %s,
                database_systems = %s,
                object_oriented_programming = %s,
                advanced_software_engineering = %s,
                artificial_intelligence = %s,
                network_security = %s,
                basic_electronics = %s,
                circuit_analysis = %s,
                microprocessor_systems = %s,
                digital_electronics = %s,
                embedded_systems_design = %s,
                power_electronics = %s,
                foundations_of_industrial_management = %s,
                operations_management = %s,
                strategic_management = %s,
                linear_algebra = %s,
                numerical_methods = %s,
                optimization_techniques = %s,
                introduction_to_probability_and_statistics = %s,
                statistical_inference = %s,
                time_series_analysis = %s
            WHERE user_id = %s
            """
            values = (
                data['programming_fundamentals'], data['data_structures_and_algorithms'], data['operating_systems'],
                data['database_systems'], data['object_oriented_programming'], data['advanced_software_engineering'],
                data['artificial_intelligence'], data['network_security'], data['basic_electronics'],
                data['circuit_analysis'], data['microprocessor_systems'], data['digital_electronics'],
                data['embedded_systems_design'], data['power_electronics'], data['foundations_of_industrial_management'],
                data['operations_management'], data['strategic_management'], data['linear_algebra'],
                data['numerical_methods'], data['optimization_techniques'], data['introduction_to_probability_and_statistics'],
                data['statistical_inference'], data['time_series_analysis'], user_id
            )
        else:
            # Insert new results
            sql = """
            INSERT INTO results (user_id, programming_fundamentals, data_structures_and_algorithms, operating_systems, 
                database_systems, object_oriented_programming, advanced_software_engineering, artificial_intelligence, 
                network_security, basic_electronics, circuit_analysis, microprocessor_systems, digital_electronics, 
                embedded_systems_design, power_electronics, foundations_of_industrial_management, operations_management, 
                strategic_management, linear_algebra, numerical_methods, optimization_techniques, 
                introduction_to_probability_and_statistics, statistical_inference, time_series_analysis) 
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """
            values = (
                user_id, data['programming_fundamentals'], data['data_structures_and_algorithms'], data['operating_systems'],
                data['database_systems'], data['object_oriented_programming'], data['advanced_software_engineering'],
                data['artificial_intelligence'], data['network_security'], data['basic_electronics'],
                data['circuit_analysis'], data['microprocessor_systems'], data['digital_electronics'],
                data['embedded_systems_design'], data['power_electronics'], data['foundations_of_industrial_management'],
                data['operations_management'], data['strategic_management'], data['linear_algebra'],
                data['numerical_methods'], data['optimization_techniques'], data['introduction_to_probability_and_statistics'],
                data['statistical_inference'], data['time_series_analysis']
            )

        cursor.execute(sql, values)
        db.commit()
        return jsonify({'message': 'Results submitted successfully'})
    except Exception as e:
        app.logger.error(f"Error submitting results: {str(e)}")  # Debugging statement
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        db.close()

@app.route('/logout')
def logout():
    session.clear()
    return jsonify({"message": "Logged out successfully"})

if __name__ == '__main__':
    debug_mode = os.getenv('FLASK_DEBUG', 'True').lower() in ('true', '1', 't')
    port = int(os.getenv('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=debug_mode)