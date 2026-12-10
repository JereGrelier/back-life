export {
  birthPerson,
  COHORT_MAX,
  COHORT_TARGET,
  nextPersonId,
  spawnCohort,
} from "./spawn.js";
export type { SpawnOptions } from "./spawn.js";
export { tickAgents } from "./tick.js";
export type { AgentTickResult } from "./tick.js";
export {
  narrateAgendaShift,
  narrateBirth,
  narrateDeath,
  narrateFlee,
  narrateMeet,
  narrateMigrate,
  narrateTieFollowUp,
  narrateWork,
} from "./narrate.js";
export type { LifeNarration, LifeShock, NarrateOpts } from "./narrate.js";
export { pickPersonName } from "./names.js";
