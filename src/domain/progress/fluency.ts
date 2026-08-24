// Fluency defined by ability, not a single number (§53). We still compute an
// overall 0..100 for rollups, but always present it as a capability stage.

export interface FluencyStage {
  stage: string;
  ability: string;
}

const STAGES: { min: number; stage: string; ability: string }[] = [
  { min: 80, stage: "Advanced", ability: "Can take part in professional and social conversations naturally." },
  { min: 65, stage: "Upper Intermediate", ability: "Can discuss unfamiliar topics with some difficulty." },
  { min: 45, stage: "Intermediate", ability: "Can maintain everyday conversations." },
  { min: 25, stage: "Elementary", ability: "Can handle basic daily situations." },
  { min: 10, stage: "Beginner", ability: "Can introduce yourself and use set phrases." },
  { min: 0, stage: "Absolute Beginner", ability: "Just getting started with sounds and first words." },
];

export function fluencyStage(overall: number): FluencyStage {
  const s = STAGES.find((x) => overall >= x.min) ?? STAGES[STAGES.length - 1];
  return { stage: s.stage, ability: s.ability };
}

/** Overall estimate = average of the macro skill scores (§28). */
export function overallLevel(skillScores: number[]): number {
  if (skillScores.length === 0) return 0;
  const sum = skillScores.reduce((a, b) => a + b, 0);
  return Math.round(sum / skillScores.length);
}
