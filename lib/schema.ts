export const analysisSchema = {
  type: "object",
  required: [
    "summary",
    "scores",
    "timeline",
    "improvements",
    "tomorrowPlan",
    "microLesson",
  ],
  properties: {
    summary: { type: "string" },

    scores: {
      type: "object",
      required: ["focus", "efficiency", "learning"],
      properties: {
        focus: { type: "integer", minimum: 0, maximum: 100 },
        efficiency: { type: "integer", minimum: 0, maximum: 100 },
        learning: { type: "integer", minimum: 0, maximum: 100 },
      },
    },

    timeline: {
      type: "array",
      items: {
        type: "object",
        required: ["timestampSec", "eventType", "detail", "confidence"],
        properties: {
          timestampSec: { type: "integer", minimum: 0 },
          eventType: {
            type: "string",
            enum: [
              "TAB_SWITCHING",
              "REPEATED_SEARCH",
              "ERROR_ENCOUNTERED",
              "IDLE",
              "PROGRESS_MOMENT",
              "DISTRACTION",
            ],
          },
          detail: { type: "string" },
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
      },
    },

    improvements: {
      type: "array",
      items: {
        type: "object",
        required: ["issue", "whyItMatters", "fix"],
        properties: {
          issue: { type: "string" },
          whyItMatters: { type: "string" },
          fix: { type: "string" },
        },
      },
    },

    tomorrowPlan: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 7,
    },

    microLesson: {
      type: "object",
      required: ["title", "durationSec", "keyPoints", "practiceTask"],
      properties: {
        title: { type: "string" },
        durationSec: { type: "integer", minimum: 30, maximum: 240 },
        keyPoints: {
          type: "array",
          items: { type: "string" },
          minItems: 3,
          maxItems: 6,
        },
        practiceTask: { type: "string" },
      },
    },
  },
} as const;
