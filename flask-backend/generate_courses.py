import pandas as pd
import numpy as np

subject_modules = {
    'Introduction to Computer Systems': 'Computer Sciences',
    'Programming Fundamentals': 'Computer Sciences',
    'Data Structures and Algorithms': 'Computer Sciences',
    'Operating Systems': 'Computer Sciences',
    'Database Systems': 'Computer Sciences',
    'Object-Oriented Programming': 'Computer Sciences',
    'Advanced Software Engineering': 'Computer Sciences',
    'Artificial Intelligence': 'Computer Sciences',
    'Network Security': 'Computer Sciences',
    'Basic Electronics': 'Electronics',
    'Circuit Analysis': 'Electronics',
    'Microprocessor Systems': 'Electronics',
    'Digital Electronics': 'Electronics',
    'Embedded Systems Design': 'Electronics',
    'Power Electronics': 'Electronics',
    'Foundations of Industrial Management': 'Industrial Management',
    'Operations Management': 'Industrial Management',
    'Strategic Management': 'Industrial Management',
    'Linear Algebra': 'Mathematics',
    'Numerical Methods': 'Mathematics',
    'Optimization Techniques': 'Mathematics',
    'Introduction to Probability and Statistics': 'Statistics',
    'Statistical Inference': 'Statistics',
    'Time Series Analysis': 'Statistics'
}

platforms = ['Coursera', 'edX', 'Udemy', 'Khan Academy', 'Udacity', 'MIT OpenCourseWare']
levels = ['Beginner', 'Intermediate', 'Advanced', 'All Levels']
orgs = ['Pro Tutors', 'NextGen Learning', 'Global Educators', 'Skill Builders', 'MITx', 'Stanford Online', 'DeepLearning.AI', 'IBM Academic', 'Google Cloud']

logos = {
    'Coursera': 'https://d3njjcbhbojbot.cloudfront.net/api/utilities/v1/imageproxy/https://coursera.s3.amazonaws.com/media/coursera-rebrand-logo-square.png',
    'edX': 'https://images.unsplash.com/photo-1501504905252-473c47e087f8?w=600&auto=format&fit=crop&q=80',
    'Udemy': 'https://freelogopng.com/images/all_img/1683006968udemy-icon-png.png',
    'Khan Academy': 'https://images.seeklogo.com/logo-png/39/1/khan-academy-logo-png_seeklogo-394590.png',
    'Udacity': 'https://n5su3bze2ea.b-cdn.net/brands/8s639cxjitj.png?width=640',
    'MIT OpenCourseWare': 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=600&auto=format&fit=crop&q=80'
}

np.random.seed(42)
rows = []

for subject, module in subject_modules.items():
    for p in platforms:
        for lvl in levels:
            for i in range(1, 4):
                ratings = round(float(np.random.uniform(3.9, 4.9)), 1)
                reviews = int(np.random.randint(450, 15000))
                views = int(np.random.randint(10000, 950000))
                duration = f"{np.random.randint(12, 75)} hours"
                org = np.random.choice(orgs)
                
                clean_slug = subject.lower().replace(" ", "-")
                clean_p = p.lower().replace(" ", "")
                
                title_templates = [
                    f"Comprehensive Masterclass in {subject}",
                    f"Applied {subject} Specialization ({lvl})",
                    f"Essential Foundations of {subject}",
                    f"{subject}: Theory and Practical Implementation"
                ]
                title = f"{title_templates[(i + len(subject)) % len(title_templates)]} - {p}"
                desc = f"Master fundamental and advanced principles in {subject} aligned with your degree syllabus. Learn theoretical foundations, hands-on problem sets, and practical real-world applications."
                url = f"https://www.{clean_p}.com/course/{clean_slug}-{lvl.lower()}"
                img = logos.get(p, "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80")
                
                rows.append({
                    'Module': module,
                    'Course': subject,
                    'Language': 'English',
                    'Platform': p,
                    'Level': lvl,
                    'Duration': duration,
                    'Ratings': ratings,
                    'Reviews_Count': reviews,
                    'Title': title,
                    'Description': desc,
                    'Published_At': '2023-01-15',
                    'Views': views,
                    'Organization': org,
                    'URLs': url,
                    'Images': img
                })

df_new = pd.DataFrame(rows)
df_new.to_csv('synthetic_courses_dataset2.csv', index=False)
print(f"Generated new rich course dataset with {len(df_new)} courses across {len(subject_modules)} subjects.")
