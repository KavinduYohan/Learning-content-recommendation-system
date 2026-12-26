// The degree's subject lines. `level` is the first digit of the course number.
const course = (key, name, code) => ({ key, name, code, level: Number(code.split(" ")[1][0]) });

export const SUBJECT_LINES = [
  {
    id: "cmis",
    name: "Computer Science & Software",
    courses: [
      course("programming_fundamentals", "Programming Fundamentals", "CMIS 2123"),
      course("data_structures_and_algorithms", "Data Structures & Algorithms", "CMIS 2214"),
      course("operating_systems", "Operating Systems", "CMIS 3114"),
      course("database_systems", "Database Systems", "CMIS 3122"),
      course("object_oriented_programming", "Object-Oriented Programming", "CMIS 3134"),
      course("advanced_software_engineering", "Advanced Software Engineering", "CMIS 4114"),
      course("artificial_intelligence", "Artificial Intelligence", "CMIS 4123"),
      course("network_security", "Network Security", "CMIS 4134"),
    ],
  },
  {
    id: "eltn",
    name: "Electronics & Systems",
    courses: [
      course("basic_electronics", "Basic Electronics", "ELTN 2112"),
      course("circuit_analysis", "Circuit Analysis", "ELTN 2232"),
      course("microprocessor_systems", "Microprocessor Systems", "ELTN 3113"),
      course("digital_electronics", "Digital Electronics", "ELTN 3133"),
      course("embedded_systems_design", "Embedded Systems Design", "ELTN 4114"),
      course("power_electronics", "Power Electronics", "ELTN 4213"),
    ],
  },
  {
    id: "math",
    name: "Mathematics & Statistics",
    courses: [
      course("linear_algebra", "Linear Algebra", "MATH 2114"),
      course("introduction_to_probability_and_statistics", "Probability & Statistics", "STAT 2112"),
      course("numerical_methods", "Numerical Methods", "MATH 3114"),
      course("statistical_inference", "Statistical Inference", "STAT 3112"),
      course("optimization_techniques", "Optimization Techniques", "MATH 4114"),
      course("time_series_analysis", "Time Series Analysis", "STAT 4114"),
    ],
  },
  {
    id: "imgt",
    name: "Industrial Management",
    courses: [
      course("foundations_of_industrial_management", "Foundations of Industrial Management", "IMGT 2112"),
      course("operations_management", "Operations Management", "IMGT 3112"),
      course("strategic_management", "Strategic Management", "IMGT 4016"),
    ],
  },
];

export const LEVELS = [2, 3, 4];
export const ALL_COURSES = SUBJECT_LINES.flatMap((line) => line.courses);
export const GRADES = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "E"];

// Same thresholds the recommendation service uses: C+ and below counts as weak.
const STRONG = new Set(["A+", "A", "A-", "B+", "B", "B-"]);

export const isGraded = (grade) => GRADES.includes(grade);
export const isWeak = (grade) => isGraded(grade) && !STRONG.has(grade);
