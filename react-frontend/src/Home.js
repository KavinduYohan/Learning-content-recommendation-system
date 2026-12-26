import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import Navbar from "./components/Navbar";
import PathMap from "./components/PathMap";
import { ALL_COURSES, isGraded, isWeak } from "./curriculum";
import "./Home.css";

const API = "http://localhost:5000";

function nextStep(profile, graded, weak) {
  if (!profile) {
    return {
      title: "Start with your profile",
      text: "Tell us your degree, goals and preferred language so recommendations fit you.",
      to: "/profile",
      action: "Complete profile"
    };
  }
  if (graded.length === 0) {
    return {
      title: "Add your grades to fill in the map",
      text: "Recommendations will then focus on the subjects where you need the most help.",
      to: "/results",
      action: "Add grades"
    };
  }
  if (weak.length > 0) {
    const names = weak.slice(0, 2).map((c) => c.name).join(" and ");
    const more = weak.length > 2 ? `, plus ${weak.length - 2} more` : "";
    return {
      title: `Work on ${names}${more}`,
      text: "You scored C+ or below here. We've picked courses and videos to help you catch up.",
      to: "/recommendations",
      action: "See recommendations"
    };
  }
  return {
    title: "Your grades are strong so far",
    text: "See courses and videos picked for your goals and interests.",
    to: "/recommendations",
    action: "See recommendations"
  };
}

function Home() {
  const [state, setState] = useState({ status: "loading", profile: null, results: null });

  useEffect(() => {
    let active = true;
    const options = { withCredentials: true };
    Promise.all([
      axios.get(`${API}/get-user-data`, options).catch((err) => {
        if (err.response?.status === 404) return { data: null }; // no profile saved yet
        throw err;
      }),
      axios.get(`${API}/get-results`, options)
    ])
      .then(([profile, results]) => {
        if (active) setState({ status: "ready", profile: profile.data, results: results.data.results });
      })
      .catch((err) => {
        if (active) setState({ status: err.response?.status === 401 ? "expired" : "error", profile: null, results: null });
      });
    return () => {
      active = false;
    };
  }, []);

  const { status, profile, results } = state;
  const graded = ALL_COURSES.filter((c) => isGraded(results?.[c.key]));
  const weak = graded.filter((c) => isWeak(results[c.key]));
  const step = nextStep(profile, graded, weak);
  const name = profile?.first_name || localStorage.getItem("username");

  return (
    <>
      <Navbar />
      <main className="page">
        <h1 className="page-title">Hello, {name}</h1>

        {status === "loading" && <p className="page-lead" role="status">Loading your degree map…</p>}

        {status === "expired" && (
          <div className="notice error home-notice" role="alert">
            <span>Your session has ended. <Link to="/login">Log in again</Link> to see your degree map.</span>
          </div>
        )}

        {status === "error" && (
          <div className="notice error home-notice" role="alert">
            <span>Your data couldn't be loaded. Check that the server is running, then reload the page.</span>
          </div>
        )}

        {status === "ready" && (
          <>
            <section className="next-step">
              <div>
                <h2>{step.title}</h2>
                <p>{step.text}</p>
              </div>
              <Link to={step.to} className="btn btn-primary">{step.action}</Link>
            </section>

            <section aria-labelledby="map-title">
              <div className="map-heading">
                <h2 id="map-title">Your degree map</h2>
                <p>{graded.length} of {ALL_COURSES.length} courses graded. Select a course to change its grade.</p>
              </div>
              <PathMap results={results} />
            </section>
          </>
        )}
      </main>
    </>
  );
}

export default Home;
