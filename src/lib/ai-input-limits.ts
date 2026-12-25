export const aiInputLimits = {
  summarizer: 10_000,
  grammar: 5_000,
  paraphraser: 5_000,
  toneChanger: 5_000,
  translator: 5_000,
  resumeImprover: 3_000,
  coverLetter: {
    jobTitle: 100,
    company: 100,
    skills: 1_000,
    experience: 3_000,
  },
  emailWriter: {
    purpose: 1_000,
    recipient: 100,
    context: 3_000,
  },
} as const
