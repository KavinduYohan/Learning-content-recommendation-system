import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import Select from "react-select";
import { FaPen, FaCheckCircle, FaExclamationCircle } from "react-icons/fa";
import "./Profile.css";

// Options such as "Videos (YouTube, Tutorials)" contain commas, so only split outside brackets.
const splitList = (value) =>
  value ? value.split(/,(?![^(]*\))/).map((item) => item.trim()).filter(Boolean) : [];

// Imported records store missing text as "nan" and levels as "Level 4".
const cleanText = (value) => (!value || String(value).toLowerCase() === "nan" ? "" : value);
const cleanLevel = (value) => cleanText(value) && String(value).replace(/^level\s*/i, "");

const selectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: "46px",
    borderWidth: "1.5px",
    borderRadius: "8px",
    borderColor: state.isFocused ? "var(--indigo)" : "var(--field-border)",
    boxShadow: state.isFocused ? "0 0 0 3px rgba(43, 59, 191, 0.28)" : "none",
    "&:hover": { borderColor: "var(--indigo)" }
  }),
  menu: (base) => ({ ...base, zIndex: 30 }),
  option: (base, state) => ({
    ...base,
    backgroundColor: state.isFocused ? "var(--wash)" : "transparent",
    color: "var(--ink)"
  }),
  multiValue: (base) => ({ ...base, backgroundColor: "var(--wash)", borderRadius: "6px" }),
  multiValueLabel: (base) => ({ ...base, color: "var(--ink)", fontWeight: 600 }),
  placeholder: (base) => ({ ...base, color: "#6b7393" })
};

function TextField({ id, label, value, editing, onChange, as: Control = "input", options, optional }) {
  const shown = options ? options.find((o) => String(o.value) === String(value))?.label || value : value;
  if (!editing) {
    return (
      <div className="detail">
        <dt>{label}</dt>
        <dd className={shown ? "" : "detail-empty"}>{shown || "Not added"}</dd>
      </div>
    );
  }
  return (
    <div className="detail">
      <label htmlFor={id}>{label}{optional && <span className="detail-optional"> (optional)</span>}</label>
      <Control id={id} className="field" value={value} onChange={(e) => onChange(e, id)} required={!optional}>
        {options && [
          <option key="" value="">Choose one</option>,
          ...options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)
        ]}
      </Control>
    </div>
  );
}

function ListField({ id, label, values, choices, editing, onChange }) {
  if (!editing) {
    return (
      <div className="detail">
        <dt>{label}</dt>
        <dd className={values.length ? "" : "detail-empty"}>
          {values.length ? (
            <ul className="detail-tags">{values.map((v) => <li key={v}>{v}</li>)}</ul>
          ) : (
            "Not added"
          )}
        </dd>
      </div>
    );
  }
  const toOption = (v) => ({ value: v, label: v });
  return (
    <div className="detail">
      <label htmlFor={id}>{label}<span className="detail-optional"> (optional)</span></label>
      <Select
        isMulti
        inputId={id}
        styles={selectStyles}
        options={choices.map(toOption)}
        value={values.map(toOption)}
        onChange={(opts) => onChange(opts, id)}
        placeholder="Choose any that apply"
      />
    </div>
  );
}

function Profile() {
  const [studentDetails, setStudentDetails] = useState({
    student_number: "",
    first_name: "",
    last_name: "",
    level: "",
    program: "",
    preferred_learning_methods: [],
    preferred_study_times: [],
    preferred_languages: [],
    challenging_subject_areas: [],
    preferred_content_platforms: [],
    topics_of_interest: [],
    future_goals: "",
    challenges: "",
    suggestions: ""
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState({ text: "", type: "" });
  const [isEditing, setIsEditing] = useState(false);
  const [isNew, setIsNew] = useState(false);

  const levels = [1, 2, 3, 4];
  const programs = [
    "B.Sc. (General) Degree",
    "B.Sc. (Joint Major) Degree",
    "B.Sc. (Special) Degree",
    "B.Sc. (Special/Joint Major/General) Degree (For level 1, 2)"
  ];
  const learningMethods = [
    "Videos (YouTube, Tutorials)",
    "Text-Based (Notes, Articles)",
    "Interactive (Quizzes, Tutorials)",
    "Hands-On (Projects, Practical Work)"
  ];
  const studyTimes = ["Morning", "Afternoon", "Evening"];
  const languages = ["English", "Sinhala", "Tamil"];
  const challengingSubjects = [
    "Computer Sciences",
    "Industrial Management",
    "Electronics",
    "Mathematics & Statistics"
  ];
  const contentPlatforms = [
    "YouTube",
    "Coursera",
    "Khan Academy",
    "Udemy",
    "Udacity"
  ];
  const topicsOfInterest = [
    "Web Development",
    "Machine Learning",
    "Supply Chain Management",
    "Logistics and Transportation",
    "Digital Electronics",
    "Robotics and Automation",
    "Statistical Modeling",
    "Time Series Analysis",
    "Artificial Intelligence",
    "Data Science",
    "Cybersecurity"
  ];

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("http://localhost:5000/get-user-data", {
        credentials: "include"
      });

      if (response.ok) {
        const data = await response.json();
        setStudentDetails({
          student_number: data.student_number || "",
          first_name: data.first_name || "",
          last_name: data.last_name || "",
          level: cleanLevel(data.level),
          program: data.program || "",
          preferred_learning_methods: splitList(cleanText(data.preferred_learning_method)),
          preferred_study_times: splitList(cleanText(data.preferred_study_time)),
          preferred_languages: splitList(cleanText(data.preferred_language)),
          challenging_subject_areas: splitList(cleanText(data.challenging_subject_areas)),
          preferred_content_platforms: splitList(cleanText(data.preferred_content_platforms)),
          topics_of_interest: splitList(cleanText(data.topics_of_interest)),
          future_goals: cleanText(data.future_goals),
          challenges: cleanText(data.challenges),
          suggestions: cleanText(data.suggestions)
        });
      } else if (response.status === 404) {
        setIsNew(true);
        setIsEditing(true);
      } else {
        setStatusMessage({
          text:
            response.status === 401
              ? "Your session has ended. Log in again to see your profile."
              : "Your profile couldn't be loaded. Reload the page to try again.",
          type: "error"
        });
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
      setStatusMessage({
        text: "Your profile couldn't be loaded. Check that the server is running, then reload.",
        type: "error"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMultiSelectChange = (selectedOptions, field) => {
    const values = selectedOptions ? selectedOptions.map((opt) => opt.value) : [];
    setStudentDetails((prev) => ({ ...prev, [field]: values }));
  };

  const handleInputChange = (e, field) => {
    setStudentDetails((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusMessage({ text: "", type: "" });

    try {
      const response = await fetch("http://localhost:5000/submit-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(studentDetails)
      });

      if (response.ok) {
        setStatusMessage({
          text: "Profile saved. Your recommendations now use it.",
          type: "success"
        });
        setIsEditing(false);
        setIsNew(false);
      } else {
        const errData = await response.json();
        setStatusMessage({
          text: errData.error || "Your profile wasn't saved. Try again.",
          type: "error"
        });
      }
    } catch (error) {
      setStatusMessage({
        text: "Your profile wasn't saved. Check your connection and try again.",
        type: "error"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const fullName = `${studentDetails.first_name} ${studentDetails.last_name}`.trim();
  const initials = `${studentDetails.first_name.charAt(0)}${studentDetails.last_name.charAt(0)}`.toUpperCase();

  const cancelEditing = () => {
    setIsEditing(false);
    setStatusMessage({ text: "", type: "" });
    fetchUserData();
  };

  const text = (id, label, extra) => (
    <TextField id={id} label={label} value={studentDetails[id]} editing={isEditing} onChange={handleInputChange} {...extra} />
  );
  const list = (id, label, choices) => (
    <ListField id={id} label={label} values={studentDetails[id]} choices={choices} editing={isEditing} onChange={handleMultiSelectChange} />
  );
  // View mode is a description list; edit mode is a plain group of fields
  const Group = isEditing ? "div" : "dl";

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="profile-head">
          {initials && <span className="profile-initials" aria-hidden="true">{initials}</span>}
          <div>
            <h1 className="page-title">{fullName || "Your profile"}</h1>
            <p className="page-lead">
              {isNew
                ? "Fill this in once and your recommendations will match your degree, language and goals."
                : "Your recommendations are based on these details and your grades."}
            </p>
          </div>
          {!isEditing && !isLoading && (
            <button type="button" className="btn btn-secondary" onClick={() => { setStatusMessage({ text: "", type: "" }); setIsEditing(true); }}>
              <FaPen aria-hidden="true" /> Edit profile
            </button>
          )}
        </div>

        {statusMessage.text && (
          <div className={`notice ${statusMessage.type}`} role={statusMessage.type === "error" ? "alert" : "status"}>
            {statusMessage.type === "success" ? <FaCheckCircle aria-hidden="true" /> : <FaExclamationCircle aria-hidden="true" />}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {isLoading ? (
          <p role="status">Loading your profile…</p>
        ) : (
          <form onSubmit={handleSubmit} className={isEditing ? "profile-form editing" : "profile-form"}>
            <section className="profile-section">
              <h2>About you</h2>
              <Group className="profile-fields">
                {text("first_name", "First name")}
                {text("last_name", "Last name")}
                {text("student_number", "Student number")}
                {text("level", "Level", { as: "select", options: levels.map((l) => ({ value: l, label: `Level ${l}` })) })}
                {text("program", "Degree programme", { as: "select", options: programs.map((p) => ({ value: p, label: p })) })}
              </Group>
            </section>

            <section className="profile-section">
              <h2>How you like to study</h2>
              <Group className="profile-fields">
                {list("preferred_languages", "Languages", languages)}
                {list("preferred_study_times", "Time of day", studyTimes)}
                {list("preferred_learning_methods", "Ways of learning", learningMethods)}
                {list("preferred_content_platforms", "Platforms", contentPlatforms)}
              </Group>
            </section>

            <section className="profile-section">
              <h2>Where you're heading</h2>
              <Group className="profile-fields">
                {list("topics_of_interest", "Topics you're interested in", topicsOfInterest)}
                {list("challenging_subject_areas", "Subjects you find hard", challengingSubjects)}
                {text("future_goals", "Career goal", { optional: true })}
                {text("challenges", "What gets in the way of studying", { as: "textarea", optional: true })}
                {text("suggestions", "What would help", { as: "textarea", optional: true })}
              </Group>
            </section>

            {isEditing && (
              <div className="save-bar">
                <span>Changes aren't saved until you press Save profile.</span>
                <div className="save-bar-actions">
                  {!isNew && (
                    <button type="button" className="btn btn-secondary" onClick={cancelEditing}>Cancel</button>
                  )}
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    {isSubmitting ? "Saving…" : "Save profile"}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </main>
    </>
  );
}

export default Profile;
