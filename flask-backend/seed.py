import os
import re
import pandas as pd
import psycopg2
from werkzeug.security import generate_password_hash
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

CSV_FILE = "Student_Course_Results_With_Names.csv"
SCHEMA_FILE = "schema_postgres.sql"

def get_db_connection():
    return psycopg2.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", 5432)),
        user=os.getenv("DB_USER", "postgres"),
        password=os.getenv("DB_PASSWORD", ""),
        dbname=os.getenv("DB_NAME", "LPR")
    )

def init_tables(conn):
    print("Ensuring tables exist...")
    if os.path.exists(SCHEMA_FILE):
        with open(SCHEMA_FILE, "r", encoding="utf-8") as f:
            sql = f.read()
        with conn.cursor() as cur:
            cur.execute(sql)
            conn.commit()
        print("Schema applied successfully.")

def clean_grade(val):
    if pd.isna(val):
        return None
    val_str = str(val).strip()
    if ":" in val_str:
        val_str = val_str.split(":", 1)[1].strip()
    if val_str.lower() in ["none", "nan", "", "null"]:
        return None
    return val_str

def seed_database():
    if not os.path.exists(CSV_FILE):
        print(f"Error: {CSV_FILE} not found!")
        return

    print(f"Reading dataset {CSV_FILE}...")
    df = pd.read_csv(CSV_FILE)
    print(f"Loaded {len(df)} rows.")

    conn = get_db_connection()
    init_tables(conn)

    # Password for all seeded users: password123
    default_password = "password123"
    hashed_password = generate_password_hash(default_password)

    users_created = 0
    students_created = 0
    results_created = 0

    with conn.cursor() as cur:
        # Also create a standard demo test user: 'demo' / 'password123'
        cur.execute("SELECT id FROM users WHERE username = %s", ("demo",))
        demo_user = cur.fetchone()
        if not demo_user:
            cur.execute("INSERT INTO users (username, password) VALUES (%s, %s) RETURNING id", ("demo", hashed_password))
            demo_user_id = cur.fetchone()[0]
            print(f"Created default user: username='demo', password='{default_password}'")
        else:
            demo_user_id = demo_user[0]

        for index, row in df.iterrows():
            student_id = str(row.get("Student ID", "")).strip()
            if not student_id or student_id.lower() == "nan":
                continue

            username = f"student_{student_id}"

            # 1. Insert or get User
            cur.execute("SELECT id FROM users WHERE username = %s", (username,))
            user_row = cur.fetchone()
            if user_row:
                user_id = user_row[0]
            else:
                cur.execute(
                    "INSERT INTO users (username, password) VALUES (%s, %s) RETURNING id",
                    (username, hashed_password)
                )
                user_id = cur.fetchone()[0]
                users_created += 1

            # If demo user didn't have student details, link first row to demo as well
            if index == 0:
                cur.execute("SELECT id FROM students WHERE user_id = %s", (demo_user_id,))
                if not cur.fetchone():
                    cur.execute("""
                        INSERT INTO students (
                            user_id, student_number, first_name, last_name, level, program,
                            preferred_learning_method, preferred_study_time, preferred_language,
                            challenging_subject_areas, preferred_content_platforms, topics_of_interest,
                            future_goals, challenges, suggestions
                        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """, (
                        demo_user_id, student_id, "Demo", "Student",
                        str(row.get("Level", "")), str(row.get("Program", "")),
                        str(row.get("Preferred Learning Method", "")), str(row.get("Preferred Study Time", "")),
                        str(row.get("Preferred Language for Learning Materials", "")), str(row.get("Challenging Subject Areas", "")),
                        str(row.get("Preferred Content Platforms", "")), str(row.get("Topics of Interest", "")),
                        str(row.get("Future Goals", "")), str(row.get("Challenges", "")), str(row.get("Suggestions", ""))
                    ))

            # 2. Insert or update Student profile
            cur.execute("SELECT id FROM students WHERE user_id = %s", (user_id,))
            student_exists = cur.fetchone()

            if not student_exists:
                cur.execute("""
                    INSERT INTO students (
                        user_id, student_number, first_name, last_name, level, program,
                        preferred_learning_method, preferred_study_time, preferred_language,
                        challenging_subject_areas, preferred_content_platforms, topics_of_interest,
                        future_goals, challenges, suggestions
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """, (
                    user_id,
                    student_id,
                    f"Student_{student_id}",
                    "User",
                    str(row.get("Level", "")),
                    str(row.get("Program", "")),
                    str(row.get("Preferred Learning Method", "")),
                    str(row.get("Preferred Study Time", "")),
                    str(row.get("Preferred Language for Learning Materials", "")),
                    str(row.get("Challenging Subject Areas", "")),
                    str(row.get("Preferred Content Platforms", "")),
                    str(row.get("Topics of Interest", "")),
                    str(row.get("Future Goals", "")),
                    str(row.get("Challenges", "")),
                    str(row.get("Suggestions", ""))
                ))
                students_created += 1

            # 3. Insert or update Results (Academic performance)
            cur.execute("SELECT id FROM results WHERE user_id = %s", (user_id,))
            results_exists = cur.fetchone()

            if not results_exists:
                cur.execute("""
                    INSERT INTO results (
                        user_id,
                        programming_fundamentals,
                        data_structures_and_algorithms,
                        operating_systems,
                        database_systems,
                        object_oriented_programming,
                        advanced_software_engineering,
                        artificial_intelligence,
                        network_security,
                        basic_electronics,
                        circuit_analysis,
                        microprocessor_systems,
                        digital_electronics,
                        embedded_systems_design,
                        power_electronics,
                        foundations_of_industrial_management,
                        operations_management,
                        strategic_management,
                        linear_algebra,
                        numerical_methods,
                        optimization_techniques,
                        introduction_to_probability_and_statistics,
                        statistical_inference,
                        time_series_analysis
                    ) VALUES (
                        %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                        %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                        %s, %s, %s, %s
                    )
                """, (
                    user_id,
                    clean_grade(row.get("Programming Fundamentals (CMIS 2123)")),
                    clean_grade(row.get("Data Structures and Algorithms (CMIS 2214)")),
                    clean_grade(row.get("Operating Systems (CMIS 3114)")),
                    clean_grade(row.get("Database Systems (CMIS 3122)")),
                    clean_grade(row.get("Object-Oriented Programming (CMIS 3134)")),
                    clean_grade(row.get("Advanced Software Engineering (CMIS 4114)")),
                    clean_grade(row.get("Artificial Intelligence (CMIS 4123)")),
                    clean_grade(row.get("Network Security (CMIS 4134)")),
                    clean_grade(row.get("Basic Electronics (ELTN 2112)")),
                    clean_grade(row.get("Circuit Analysis (ELTN 2232)")),
                    clean_grade(row.get("Microprocessor Systems (ELTN 3113)")),
                    clean_grade(row.get("Digital Electronics (ELTN 3133)")),
                    clean_grade(row.get("Embedded Systems Design (ELTN 4114)")),
                    clean_grade(row.get("Power Electronics (ELTN 4213)")),
                    clean_grade(row.get("Foundations of Industrial Management (IMGT 2112)")),
                    clean_grade(row.get("Operations Management (IMGT 3112)")),
                    clean_grade(row.get("Strategic Management (IMGT 4016)")),
                    clean_grade(row.get("Linear Algebra (MATH 2114)")),
                    clean_grade(row.get("Numerical Methods (MATH 3114)")),
                    clean_grade(row.get("Optimization Techniques (MATH 4114)")),
                    clean_grade(row.get("Introduction to Probability and Statistics (STAT 2112)")),
                    clean_grade(row.get("Statistical Inference (STAT 3112)")),
                    clean_grade(row.get("Time Series Analysis (STAT 4114)"))
                ))
                results_created += 1

        conn.commit()
    conn.close()

    print("\n[SUCCESS] Seeding Complete!")
    print(f"Users created: {users_created}")
    print(f"Student profiles created: {students_created}")
    print(f"Academic results created: {results_created}")
    print("\n-----------------------------------------------------------")
    print("Default Test Login Credentials:")
    print("  1. Username: demo            | Password: password123")
    print("  2. Username: student_202465   | Password: password123")
    print("  3. Username: student_202265   | Password: password123")
    print("  4. Username: student_212591   | Password: password123")
    print("  (Any student: student_<StudentID> / password123)")
    print("-----------------------------------------------------------\n")

if __name__ == "__main__":
    seed_database()
