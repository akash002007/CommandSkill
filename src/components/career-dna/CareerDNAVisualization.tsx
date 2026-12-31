"use client";

import { useState } from "react";
import { CodeXml, Database, FlaskConical, Github, MousePointerClick, Target } from "lucide-react";
import { getCareerDNAScoreRating } from "./career-dna-dimensions";
import { SkillHelix } from "./SkillHelix";
import styles from "./CareerDNAVisualization.module.css";

// This is the same illustrative student as the landing-page workspace preview.
const profile = { name: "Alex Rivera", score: 84, focus: "Full-stack development" };
const skills = [
  {
    label: "Frontend", icon: CodeXml, title: "Frontend development",
    technologies: ["React", "TypeScript", "Next.js"],
    repository: "campus-events",
    evidence: "Alex built a searchable events calendar with reusable React components and typed filters.",
    next: "Add keyboard navigation to the date picker so students can use it without a mouse.",
  },
  {
    label: "Backend", icon: Database, title: "Backend development",
    technologies: ["Python", "FastAPI", "PostgreSQL"],
    repository: "study-room-api",
    evidence: "Alex built a booking API that checks room availability and stores reservations in PostgreSQL.",
    next: "Prevent double bookings when two students reserve the same room at once.",
  },
  {
    label: "Testing", icon: FlaskConical, title: "Automated testing",
    technologies: ["Jest", "Testing Library"],
    repository: "campus-events",
    evidence: "Alex tested date filters and empty search results. The sign-up flow still lacks test coverage.",
    next: "Write a test for a full event and run it on every pull request with GitHub Actions.",
  },
];

export function CareerDNAVisualization() {
  const [selected, setSelected] = useState(0);
  const skill = skills[selected];

  return (
    <div className={styles.explorer}>
      <div className={styles.preview}>
        <div className={styles.identity}>
          <span className={styles.avatar} aria-hidden="true">AR</span>
          <div>
            <p className="text-[15px] font-semibold tracking-tight">{profile.name}</p>
            <p className={styles.caption}>{profile.focus}</p>
          </div>
          <span className={styles.sample}>Sample profile</span>
        </div>
        <div className={styles.plot} role="group" aria-label="Explore a skill">
          <SkillHelix active={selected} />
          {skills.map(({ label, icon: Icon }, index) => (
            <button
              key={label}
              type="button"
              className={styles.pin}
              aria-pressed={index === selected}
              aria-controls="career-dna-evidence"
              onClick={() => setSelected(index)}
            >
              <Icon aria-hidden="true" size={16} />
              {label}
            </button>
          ))}
        </div>
        <p className={styles.hint}>
          <MousePointerClick size={16} aria-hidden="true" />
          Select a skill to see the project behind it
        </p>
      </div>

      <div className={styles.insights}>
        <div className={styles.summary}>
          <div className={styles.score} role="meter" aria-label="Sample Career Score" aria-valuenow={profile.score} aria-valuemin={0} aria-valuemax={100}
            style={{ backgroundImage: `conic-gradient(var(--score-color) ${profile.score}%, var(--border) 0)` }}>
            <span>{profile.score}</span>
          </div>
          <div>
            <p className="text-base font-semibold tracking-tight">Career Score <span className={styles.caption}>/ 100</span></p>
            <p className="mt-0.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              {getCareerDNAScoreRating(profile.score).label}
            </p>
          </div>
        </div>

        <div id="career-dna-evidence" aria-live="polite" aria-atomic="true">
          <div className={styles.detail} key={skill.label}>
            <h3 className="text-[22px] font-bold leading-tight tracking-tight">{skill.title}</h3>
            <ul aria-label="Technologies" className={styles.tools}>
              {skill.technologies.map(tool => <li key={tool}>{tool}</li>)}
            </ul>
            <p className={styles.source}><Github aria-hidden="true" size={16} />{skill.repository}</p>
            <p className={styles.body}>{skill.evidence}</p>
            <div className={styles.next}>
              <h4 className="flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-300">
                <Target aria-hidden="true" size={16} />Suggested next step
              </h4>
              <p className={styles.body}>{skill.next}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
