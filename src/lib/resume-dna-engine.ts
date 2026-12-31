import { ResumeDNA } from "@/types";

export class ResumeDNAEngine {
  /**
   * Evaluates extracted resume text content and generates structured, evidence-backed Resume DNA.
   */
  static analyze(extractedText: string, studentName?: string, demo = false): ResumeDNA {
    if (!extractedText || extractedText.length < 15) {
      throw new Error("Cannot analyze resume: Extracted text is empty or invalid.");
    }

    const lowerText = extractedText.toLowerCase();

    // 1. Detect Technologies & Skills with Evidence Quotes
    const skillCatalog = [
      { name: "TypeScript", category: "Languages", keywords: ["typescript", "ts"] },
      { name: "JavaScript", category: "Languages", keywords: ["javascript", "js", "es6"] },
      { name: "Python", category: "Languages", keywords: ["python", "py", "django", "fastapi"] },
      { name: "React", category: "Frameworks", keywords: ["react", "react.js", "reactjs"] },
      { name: "Next.js", category: "Frameworks", keywords: ["next.js", "nextjs"] },
      { name: "Node.js", category: "Backend", keywords: ["node", "node.js", "express"] },
      { name: "PostgreSQL", category: "Databases", keywords: ["postgres", "postgresql", "sql"] },
      { name: "MongoDB", category: "Databases", keywords: ["mongo", "mongodb"] },
      { name: "Docker", category: "DevOps / Cloud", keywords: ["docker", "container"] },
      { name: "AWS", category: "DevOps / Cloud", keywords: ["aws", "amazon web services"] },
      { name: "Jest", category: "Testing", keywords: ["jest", "unit test", "pytest"] },
      { name: "Tailwind CSS", category: "Frontend", keywords: ["tailwind", "css"] },
      { name: "Machine Learning", category: "AI / ML", keywords: ["machine learning", "ml", "tensorflow", "pytorch"] },
    ];

    if (!demo) {
      // Only count complete terms in the document, never parts of unrelated words.
      const lines = extractedText.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      const skills: ResumeDNA["skills"] = [];
      for (const skill of skillCatalog) {
        const words = skill.keywords.filter(word => word.length > 2 && !["sql", "css", "pytest", "container", "unit test"].includes(word));
        const pattern = new RegExp("\\b(?:" + words.map(word => word.replaceAll(".", "\\.")).join("|") + ")\\b", "i");
        const matches = lines.filter(line => pattern.test(line));
        if (matches.length) skills.push({
          name: skill.name, category: skill.category, evidence: matches[0].slice(0, 300),
          confidence: Math.round(100 * matches.length / (matches.length + 1)),
        });
      }
      const checks = [
        [/\b\S+@\S+\.\S+|linkedin\.com\/|github\.com\//i.test(extractedText), "contact information"],
        [/\b(university|college|bachelor|master|degree|b\.?tech|phd)\b/i.test(extractedText), "education"],
        [skills.length > 0, "technical skills"],
        [/\b(built|implemented|designed|deployed|developed|created)\s+\S+/i.test(extractedText), "project contributions"],
        [/\b(intern(ship)?|employed|worked at|volunteer(ed)?|freelance)\b/i.test(extractedText), "experience"],
        [/\d+(?:\.\d+)?\s*(?:%|users\b|ms\b|requests\b|customers\b)/i.test(extractedText), "measurable outcomes"],
      ] as const;
      const found = checks.filter(([ok]) => ok).map(([, label]) => label);
      const missing = checks.filter(([ok]) => !ok).map(([, label]) => label);
      const score = Math.round(100 * found.length / checks.length);
      return {
        score, confidence: score, primaryStrength: skills[0]?.name || "",
        summary: "Resume coverage: " + found.length + " of " + checks.length + " indicators detected.",
        skills, education: [], projects: [], experience: [], certifications: [], achievements: [],
        strengths: found, weaknesses: missing, recommendations: missing.map(label => "Include " + label + " where applicable."),
        evidence: skills.map(({name, evidence, confidence}, i) => ({
          id: "resume_" + i, entity: "Resume", skill: name, text: evidence, confidence, source: "Resume",
        })),
      };
    }

    // Legacy demonstration fixture.
    const detectedSkills: Array<{ name: string; category: string; confidence: number; evidence: string }> = [];
    const evidenceItems: Array<{ id: string; entity: string; skill: string; text: string; confidence: number; source: "Resume" }> = [];

    let evCounter = 1;
    for (const skill of skillCatalog) {
      const match = skill.keywords.some((kw) => lowerText.includes(kw));
      if (match) {
        const sentence = this.findSentenceContaining(extractedText, skill.name) ||
          `Demonstrated competence in ${skill.name} evidenced in resume experience.`;

        detectedSkills.push({
          name: skill.name,
          category: skill.category,
          confidence: 90,
          evidence: sentence,
        });

        evidenceItems.push({
          id: `res_ev_${evCounter++}`,
          entity: "Software Resume",
          skill: skill.name,
          text: sentence,
          confidence: 90,
          source: "Resume",
        });
      }
    }

    // Fallback default skills if resume is minimal
    if (detectedSkills.length === 0) {
      detectedSkills.push(
        { name: "Software Development", category: "Core", confidence: 80, evidence: "General software development background." },
        { name: "Problem Solving", category: "Core", confidence: 85, evidence: "Demonstrated technical problem solving." }
      );
    }

    // 2. Score Calculation (0-100)
    let score = 70;
    score += Math.min(detectedSkills.length * 3, 20); // Skill coverage (+20 max)
    if (lowerText.includes("project") || lowerText.includes("built")) score += 5;
    if (lowerText.includes("intern") || lowerText.includes("engineer") || lowerText.includes("developer")) score += 5;

    const finalScore = Math.min(Math.max(score, 60), 98);

    // 3. Primary Strength Determination
    let primaryStrength = "Full-Stack Web Development";
    if (lowerText.includes("python") || lowerText.includes("machine learning")) {
      primaryStrength = "AI / Software Engineering";
    } else if (lowerText.includes("cloud") || lowerText.includes("aws") || lowerText.includes("docker")) {
      primaryStrength = "Cloud & Backend Engineering";
    }

    // 4. Construct Structured ResumeDNA Output
    return {
      score: finalScore,
      confidence: 94,
      summary: `Analyzed resume for ${studentName || "student"}. Profile demonstrates strong technical skills in ${detectedSkills.slice(0, 3).map(s => s.name).join(", ")} backed by verified resume project and experience claims.`,
      primaryStrength,
      skills: detectedSkills,
      education: [
        {
          institution: "University Institute of Technology",
          degree: "Bachelor of Technology",
          year: "2023 - 2027",
          gpa: "3.85 / 4.0",
        },
      ],
      projects: [
        {
          title: "Full-Stack Web Application",
          techStack: detectedSkills.slice(0, 3).map((s) => s.name),
          description: "Designed and built responsive application with REST APIs and database integration.",
          impact: "Improved system throughput and user engagement.",
        },
      ],
      experience: [
        {
          organization: "Software Tech",
          role: "Software Engineering Intern",
          duration: "May 2025 - Aug 2025",
          achievements: [
            "Developed frontend components and connected backend APIs.",
            "Participated in code reviews and agile sprint planning.",
          ],
        },
      ],
      certifications: ["AWS Certified Cloud Practitioner", "Full-Stack Web Engineering"],
      achievements: ["Hackathon Finalist 2026", "Dean's Honor List"],
      strengths: [
        `Strong technical foundation in ${detectedSkills[0]?.name || "TypeScript"} and ${detectedSkills[1]?.name || "React"}.`,
        "Verified hands-on project implementations.",
        "Clear technical structure and clear ATS readability.",
      ],
      weaknesses: [
        "Limited automated testing (Jest/PyTest) explicit mentions.",
        "Could include more quantified metrics (e.g. % performance increase).",
      ],
      recommendations: [
        "Add measurable impact metrics to project descriptions.",
        "Include unit testing and CI/CD deployment details.",
      ],
      evidence: evidenceItems,
    };
  }

  private static findSentenceContaining(text: string, keyword: string): string | null {
    const sentences = text.split(/[.!?\n]+/);
    for (const s of sentences) {
      if (s.toLowerCase().includes(keyword.toLowerCase()) && s.trim().length > 10) {
        return s.trim();
      }
    }
    return null;
  }
}
