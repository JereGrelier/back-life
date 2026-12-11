export {
  birthPerson,
  COHORT_MAX,
  COHORT_TARGET,
  makePerson,
  nextPersonId,
  pickJob,
  spawnCohort,
} from "./spawn.js";
export type { SpawnOptions } from "./spawn.js";
export {
  demoteToCold,
  HOT_MAX,
  HOT_TARGET,
  materializeHot,
  prepareHotYear,
  promoteToPerson,
  ROSTER_SIZE,
  selectHotIds,
  spawnRoster,
  syncRosterFromHot,
} from "./roster.js";
export type { SpawnRosterOptions, SelectHotArgs } from "./roster.js";
export {
  createAgentSeasonScratch,
  tickAgents,
  tickAgentsYear,
  workPurseDelta,
} from "./tick.js";
export type {
  AgentSeasonScratch,
  AgentTickOptions,
  AgentTickResult,
  AgentYearOptions,
} from "./tick.js";
export {
  narrateAgendaShift,
  narrateBirth,
  narrateDeath,
  narrateDialogue,
  narrateFlee,
  narrateMeet,
  narrateMigrate,
  narrateQuarrel,
  narrateSkirmish,
  narrateTieFollowUp,
  narrateWork,
} from "./narrate.js";
export type { LifeNarration, LifeShock, NarrateOpts } from "./narrate.js";
export { pickPersonName } from "./names.js";
