const SKILLS = ["Java", "Python", "JavaScript", "C++", "React", "Node.js", "Express",
  "MongoDB", "MySQL", "SQL", "HTML", "CSS", "AWS", "Docker", "Git",
  "Machine Learning", "Deep Learning", "Data Analysis", "Spring Boot"];

const TITLES = ["Software Engineer", "Software Developer", "Data Analyst",
  "Data Scientist", "ML Engineer", "Web Developer", "DevOps Engineer"];

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = (text, term) =>
  new RegExp(`(^|[^a-z0-9+#])${escape(term)}(?![a-z0-9+#])`, "i").test(text);

async function parseResume(buffer) {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: false });
  const full = text.join("\n");

  if (!full.trim()) throw new Error("No text found. This may be a scanned resume.");

  return {
    phone_number: full.match(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/)?.[0] || "",
    linkedin_url: full.match(/linkedin\.com\/in\/[\w-]+/i)?.[0] || "",
    skills: SKILLS.filter(s => has(full, s)).join(", "),
    job_title: TITLES.find(t => has(full, t)) || ""
  };
}

module.exports = parseResume;