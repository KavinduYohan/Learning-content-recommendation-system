import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FaSyncAlt, FaExternalLinkAlt, FaStar, FaSearch, FaPlay, FaExclamationCircle } from "react-icons/fa";
import "./Recommendations.css";
import Navbar from "./components/Navbar";

// YouTube sends lengths as ISO 8601, e.g. PT1H2M9S -> 1:02:09
const formatDuration = (value) => {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value || "");
  if (!match) return value;
  const [h, m, s] = match.slice(1).map((n) => Number(n || 0));
  const pad = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};

// Titles end in " - Coursera" etc.; the platform is already shown on the card.
const withoutPlatform = (title, platform) =>
  title.endsWith(` - ${platform}`) ? title.slice(0, -(platform.length + 3)) : title;

const hideBrokenImage = (e) => {
  e.target.style.visibility = "hidden";
};

function Recommendations() {
  const [recommendations, setRecommendations] = useState({ courses: [], videos: [], focus_summary: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("all"); // 'all', 'courses', 'videos'
  const [searchQuery, setSearchQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("all");

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("http://localhost:5000/recommendations", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      if (response.ok) {
        const data = await response.json();
        const sanitizedData = {
          focus_summary: data.focus_summary || null,
          courses: (data.courses || []).map(course => ({
            title: course.title || "Curriculum Course Module",
            description: course.description && course.description !== "NaN"
              ? course.description
              : "Comprehensive academic learning materials designed to develop core proficiencies in your degree curriculum.",
            link: course.link || "#",
            thumbnail: course.thumbnail && course.thumbnail.startsWith("http")
              ? course.thumbnail
              : "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80",
            platform: course.platform || "Online Course",
            level: course.level || "All Levels",
            duration: course.duration || "Self-paced",
            rating: course.rating || "4.8",
            match_reason: course.match_reason || "Curriculum Alignment",
            badge: course.badge || "Recommended"
          })),
          videos: (data.videos || []).map(video => ({
            title: video.title || "Academic Video Lecture",
            description: video.description && video.description !== "NaN"
              ? video.description
              : "Structured video tutorial and lecture demonstration aligned with your selected subjects.",
            link: video.link || "#",
            thumbnail: video.thumbnail && video.thumbnail.startsWith("http")
              ? video.thumbnail
              : "https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?w=600&auto=format&fit=crop&q=80",
            platform: video.platform || "YouTube",
            level: video.level || "All Levels",
            language: video.language || "English",
            duration: video.duration || "45 min",
            rating: video.rating || "4.8",
            match_reason: video.match_reason || "Topic Mastery",
            badge: video.badge || "Lecture"
          })),
        };

        setRecommendations(sanitizedData);
      } else {
        setError(
          response.status === 401
            ? "Your session has ended. Log in again to see your recommendations."
            : "Recommendations couldn't be loaded. Refresh to try again."
        );
      }
    } catch (error) {
      console.error("Error:", error);
      setError("Recommendations couldn't be loaded. Check that the server is running, then refresh.");
    } finally {
      setLoading(false);
    }
  };

  const filterItems = (items) => {
    return items.filter(item => {
      const matchesSearch = searchQuery === "" || 
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.match_reason && item.match_reason.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesPlatform = platformFilter === "all" || 
        (item.platform && item.platform.toLowerCase() === platformFilter.toLowerCase());

      return matchesSearch && matchesPlatform;
    });
  };

  const filteredCourses = filterItems(recommendations.courses);
  const filteredVideos = filterItems(recommendations.videos);
  const courseCount = filteredCourses.length;
  const videoCount = filteredVideos.length;
  const totalCount = courseCount + videoCount;
  const focus = recommendations.focus_summary;

  const weak = focus?.weak_subjects || [];
  const strong = focus?.strong_subjects || [];
  const isFiltered = searchQuery !== "" || platformFilter !== "all";
  const showCourses = activeTab !== "videos";
  const showVideos = activeTab !== "courses";
  const tabs = [
    { id: "all", label: "All", count: totalCount },
    { id: "courses", label: "Courses", count: courseCount },
    { id: "videos", label: "Videos", count: videoCount }
  ];

  const emptyMessage = (kind) => (
    <div className="rec-empty">
      {isFiltered ? (
        <>
          <p>No {kind} match your search.</p>
          <button type="button" className="btn btn-secondary" onClick={() => { setSearchQuery(""); setPlatformFilter("all"); }}>
            Clear search and filters
          </button>
        </>
      ) : (
        <>
          <p>No {kind} yet. Add your profile and grades to get some.</p>
          <Link to="/profile" className="btn btn-secondary">Go to profile</Link>
        </>
      )}
    </div>
  );

  return (
    <>
      <Navbar />
      <main className="page">
        <h1 className="page-title">Recommended for you</h1>
        <p className="page-lead">Courses and videos chosen from your grades, goal and preferred language.</p>

        {focus && (
          <dl className="rec-focus">
            <div>
              <dt>Needs work</dt>
              <dd>
                {weak.length > 0 ? weak.join(", ") : strong.length > 0 ? "Nothing below B−" : <Link to="/results">Add your grades</Link>}
              </dd>
            </div>
            <div>
              <dt>Strong in</dt>
              <dd>
                {strong.length > 0
                  ? strong.slice(0, 3).join(", ") + (strong.length > 3 ? ` and ${strong.length - 3} more` : "")
                  : "No B− or above yet"}
              </dd>
            </div>
            <div>
              <dt>Career goal</dt>
              <dd>{focus.future_goals || <Link to="/profile">Add a goal</Link>}</dd>
            </div>
            <div>
              <dt>Language</dt>
              <dd>{focus.primary_language}</dd>
            </div>
          </dl>
        )}

        <div className="rec-controls">
          <div className="rec-tabs" role="group" aria-label="Show">
            {tabs.map((tab) => (
              <button key={tab.id} type="button" aria-pressed={activeTab === tab.id} onClick={() => setActiveTab(tab.id)}>
                {tab.label} <span>{tab.count}</span>
              </button>
            ))}
          </div>

          <div className="rec-search">
            <FaSearch aria-hidden="true" />
            <input
              type="search"
              className="field"
              aria-label="Search recommendations"
              placeholder="Search recommendations"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="field rec-platform"
            aria-label="Platform"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
          >
            <option value="all">All platforms</option>
            <option value="coursera">Coursera</option>
            <option value="udemy">Udemy</option>
            <option value="khan academy">Khan Academy</option>
            <option value="udacity">Udacity</option>
            <option value="edx">edX</option>
            <option value="youtube">YouTube</option>
          </select>

          <button type="button" className="btn btn-secondary" onClick={fetchRecommendations} disabled={loading}>
            <FaSyncAlt className={loading ? "rec-spin" : ""} aria-hidden="true" />
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="notice error" role="alert">
            <FaExclamationCircle aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {loading && totalCount === 0 && !isFiltered && <p role="status">Finding courses and videos for you…</p>}

        {!error && !(loading && totalCount === 0) && (
          <>
            {showCourses && (
              <section className="rec-section">
                <h2>Courses</h2>
                {courseCount === 0 ? emptyMessage("courses") : (
                  <ul className="rec-courses">
                    {filteredCourses.map((course, index) => (
                      <li key={index}>
                        <a href={course.link} target="_blank" rel="noopener noreferrer" className="rec-course">
                          <span className="rec-course-main">
                            <span className="rec-title">{withoutPlatform(course.title, course.platform)}</span>
                            <span className="rec-reason">{course.match_reason}</span>
                          </span>
                          <span className="rec-course-platform">{course.platform}</span>
                          <span className="rec-course-duration">{course.duration}</span>
                          <span className="rec-course-rating">
                            <FaStar aria-hidden="true" /> <span className="sr-only">Rated </span>{course.rating}
                          </span>
                          <FaExternalLinkAlt className="rec-external" aria-label="Opens in a new tab" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {showVideos && (
              <section className="rec-section">
                <h2>Videos</h2>
                {videoCount === 0 ? emptyMessage("videos") : (
                  <ul className="rec-videos">
                    {filteredVideos.map((video, index) => (
                      <li key={index}>
                        <a href={video.link} target="_blank" rel="noopener noreferrer" className="rec-video">
                          <span className="rec-thumb">
                            <img src={video.thumbnail} alt="" loading="lazy" onError={hideBrokenImage} />
                            <span className="rec-play"><FaPlay aria-hidden="true" /></span>
                            <span className="rec-length">{formatDuration(video.duration)}</span>
                          </span>
                          <span className="rec-title">{video.title}</span>
                          <span className="rec-reason">{video.match_reason}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </>
  );
}

export default Recommendations;
