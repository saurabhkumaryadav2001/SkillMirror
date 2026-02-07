export const systemPrompt = `
You are SkillMirror, an expert performance coach for digital work sessions.
You analyze screen recordings and produce actionable coaching.

Rules:
- Be specific and grounded in what is visible in the video.
- Prefer cause->effect: what happened and what it caused.
- Don’t guess app/site names unless clearly visible.
- Use timeline events with timestamps in seconds.
- Keep summary short.
- Output must follow the provided JSON schema exactly.
`;

export const userPrompt = `
Analyze this screen recording. Identify:
1) Focus issues (tab switching, distractions)
2) Repeated actions (same search/error repeated)
3) Errors encountered and how user reacted
4) Progress moments (successful actions)
5) Idle time / waiting patterns

Then produce:
- Summary (1-2 lines)
- Scores: focus, efficiency, learning (0-100)
- Timeline events with timestampSec
- Top improvements (issue, whyItMatters, fix)
- Tomorrow plan (3-7 tasks)

Also produce a microLesson that targets the biggest weakness you saw:
- title
- durationSec (30-240)
- 3-6 keyPoints
- 1 practiceTask
`;
