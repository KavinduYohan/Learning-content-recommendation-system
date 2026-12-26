import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLocation } from 'react-router-dom';
import { FaCheckCircle, FaExclamationCircle } from "react-icons/fa";
import './Results.css';
import Navbar from "./components/Navbar";
import { SUBJECT_LINES, ALL_COURSES, GRADES, isGraded, isWeak } from "./curriculum";

const emptyResults = Object.fromEntries(ALL_COURSES.map((c) => [c.key, ""]));

const Results = () => {
  const [results, setResults] = useState(emptyResults);
  const [isDirty, setIsDirty] = useState(false);
  const { hash } = useLocation();

  const [studentId, setStudentId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ text: "", type: "" });
  const [loadingResults, setLoadingResults] = useState(true);
  // Saving replaces every grade, so it stays off unless the current ones loaded
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    const user_id = localStorage.getItem('user_id');
    if (user_id) {
      setStudentId(user_id);
    }
    fetchExistingResults();
  }, []);

  // Arriving from the degree map: go straight to the chosen course
  useEffect(() => {
    if (loadingResults || !hash) return;
    const field = document.getElementById(hash.slice(1));
    field?.scrollIntoView({ block: "center" });
    field?.focus({ preventScroll: true });
  }, [loadingResults, hash]);

  const fetchExistingResults = async () => {
    try {
      setLoadingResults(true);
      const response = await axios.get('http://localhost:5000/get-results', { withCredentials: true });
      if (response.data && response.data.results) {
        const data = response.data.results;
        setResults(prev => {
          const updated = { ...prev };
          Object.keys(prev).forEach(key => {
            if (data[key] !== undefined && data[key] !== null && data[key] !== "") {
              updated[key] = data[key];
            }
          });
          return updated;
        });
      }
    } catch (error) {
      setLoadFailed(true);
      setStatusMessage({
        text: error.response?.status === 401
          ? "Your session has ended. Log in again to see your grades."
          : "Your grades couldn't be loaded, so saving is turned off. Reload the page to try again.",
        type: "error"
      });
    } finally {
      setLoadingResults(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setResults(prevState => ({
      ...prevState,
      [name]: value
    }));
    setIsDirty(true);
    setStatusMessage({ text: "", type: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!studentId) {
      setStatusMessage({ text: "Your session has ended. Log in again to save your grades.", type: "error" });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage({ text: "", type: "" });

    try {
      await axios.post(
        'http://localhost:5000/submit-results',
        { ...results, student_id: studentId },
        { withCredentials: true }
      );
      setIsDirty(false);
      setStatusMessage({ text: "Grades saved. Your recommendations now use them.", type: "success" });
    } catch (error) {
      console.error('Error submitting results:', error);
      setStatusMessage({ 
        text: error.response?.data?.error || "Your grades weren't saved. Check your connection and try again.", 
        type: "error" 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const gradedCount = ALL_COURSES.filter((c) => isGraded(results[c.key])).length;

  return (
    <>
      <Navbar />
      <main className="page">
        <h1 className="page-title">Your grades</h1>
        <p className="page-lead">
          Add a grade for each course you've finished. Courses with C+ or below are prioritised in your recommendations.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="grade-lines">
            {SUBJECT_LINES.map((line) => (
              <fieldset key={line.id} className={`grade-line ${line.id}`} disabled={loadingResults || loadFailed}>
                <legend>{line.name}</legend>
                {line.courses.map((c) => {
                  const grade = results[c.key];
                  const state = !isGraded(grade) ? "" : isWeak(grade) ? "weak" : "strong";
                  return (
                    <div key={c.key} className={`grade-row ${state}`}>
                      <label htmlFor={c.key}>
                        <span className="grade-course">{c.name}</span>
                        <span className="grade-code">{c.code}, level {c.level}</span>
                      </label>
                      <select
                        id={c.key}
                        name={c.key}
                        className="field"
                        value={grade}
                        onChange={handleChange}
                      >
                        <option value="">Add grade</option>
                        <option value="None">Not taken</option>
                        {GRADES.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </fieldset>
            ))}
          </div>

          {statusMessage.text && (
            <div className={`notice ${statusMessage.type} grade-notice`} role={statusMessage.type === "error" ? "alert" : "status"}>
              {statusMessage.type === "success" ? <FaCheckCircle aria-hidden="true" /> : <FaExclamationCircle aria-hidden="true" />}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="save-bar">
            <span>
              {gradedCount} of {ALL_COURSES.length} courses graded{isDirty ? ". You have unsaved changes." : ""}
            </span>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || loadingResults || loadFailed}>
              {isSubmitting ? "Saving…" : "Save grades"}
            </button>
          </div>
        </form>
      </main>
    </>
  );
};

export default Results;
