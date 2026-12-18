// Upload kit for YouTube: title, description, tags, sources -> markdown for the GitHub Release.
import fs from "node:fs";
const S = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const m = S.meta ?? {};
const tags = (m.tags ?? []).join(", ");
const hashtags = (m.hashtags ?? ["#shorts", "#history"]).join(" ");
console.log(`## Title
\`\`\`
${m.title}
\`\`\`
## Description
\`\`\`
${m.description}

${m.lesson ? "🧭 Survival lesson: " + m.lesson + "\n\n" : ""}${m.dramatized ? "📜 " + m.dramatized + "\n\n" : ""}${hashtags}
\`\`\`
## Tags
\`\`\`
${tags}
\`\`\`
## Fact check
${(m.sources ?? []).map((s) => "- " + s).join("\n")}
${m.dramatized ? "\n**Dramatized / legend:** " + m.dramatized : ""}
${m.lesson ? "\n**Survival lesson:** " + m.lesson + "\n" + (m.lessonSources ?? []).map((s) => "- " + s).join("\n") : ""}

## Why this topic
${m.trend ?? "-"}

**Best upload time for a US audience:** 18:00–21:00 EST (06:00–09:00 WIB).
`);
