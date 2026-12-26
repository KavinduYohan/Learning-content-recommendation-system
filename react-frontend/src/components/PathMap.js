import React from "react";
import { Link } from "react-router-dom";
import { SUBJECT_LINES, LEVELS, isGraded, isWeak } from "../curriculum";
import "./PathMap.css";

const stationState = (grade) => {
  if (!isGraded(grade)) return "empty";
  return isWeak(grade) ? "weak" : "strong";
};

const describe = (grade) => {
  if (!isGraded(grade)) return "no grade yet";
  return isWeak(grade) ? `grade ${grade}, needs work` : `grade ${grade}`;
};

function PathMap({ results }) {
  return (
    <div className="map">
      <div className="map-levels" aria-hidden="true">
        {LEVELS.map((level) => (
          <span key={level} className={`map-level l${level}`}>Level {level}</span>
        ))}
      </div>

      {SUBJECT_LINES.map((line) => (
        <section key={line.id} className={`map-line ${line.id}`}>
          <h3>{line.name}</h3>
          <div className="map-track">
            {LEVELS.map((level) => (
              <ul key={level} className={`map-stops l${level}`} aria-label={`Level ${level}`}>
                {line.courses.filter((c) => c.level === level).map((c) => {
                  const grade = results?.[c.key];
                  return (
                    <li key={c.key}>
                      <Link
                        to={`/results#${c.key}`}
                        className={`map-stop ${stationState(grade)}`}
                        aria-label={`${c.name}, ${describe(grade)}`}
                      >
                        <span className="map-dot">{isGraded(grade) ? grade : ""}</span>
                        <span className="map-name">{c.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        </section>
      ))}

      <ul className="map-key">
        <li><span className="map-dot strong" />B− or above</li>
        <li><span className="map-dot weak" />C+ or below, needs work</li>
        <li><span className="map-dot empty" />No grade yet</li>
      </ul>
    </div>
  );
}

export default PathMap;
