import { createRng } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import {
  narrateDeath,
  narrateDialogue,
  narrateFlee,
  narrateMeet,
  narrateMigrate,
  narrateSkirmish,
  narrateTieFollowUp,
  narrateWork,
} from "./narrate.js";

const person = {
  id: 1,
  name: "Asha Ash",
  burgId: 1,
  age: 30,
  cultureId: 2,
  needs: { food: 0.5, safety: 0.5, belonging: 0.5, status: 0.5 },
  agenda: "stay" as const,
  ties: [],
  job: "farmer" as const,
  purse: 5,
  inventory: [],
};

const other = { ...person, id: 2, name: "Bram Oak" };

describe("narrate shock + culture", () => {
  it("flavours flee / death / migrate with macro shock", () => {
    const flee = narrateFlee(person, "Alpha", "Beta", createRng("f"), { shock: "war" });
    expect(flee.title).toMatch(/war/i);
    expect(flee.body.toLowerCase()).toMatch(/raid|smoke|steel|shelter|border|horizon/);

    const death = narrateDeath(person, "Alpha", createRng("d"), { shock: "plague" });
    expect(death.title).toMatch(/succumb/i);
    expect(death.body.toLowerCase()).toMatch(/fever|sick|plague/);

    const migrate = narrateMigrate(person, "Alpha", "Beta", createRng("m"), {
      shock: "famine",
    });
    expect(migrate.title).toMatch(/hungry/i);
    expect(migrate.body.toLowerCase()).toMatch(/grain|stores|shelves|markets|lean/);
  });

  it("weaves culture into work / meet / follow-up", () => {
    const work = narrateWork(person, "Alpha", createRng("w"), {
      cultureName: "Nordics",
      purseDelta: 3,
    });
    expect(work.title).toMatch(/farmer/i);
    expect(work.body).toMatch(/Nordics/);
    expect(work.body).toMatch(/¤3/);

    const meet = narrateMeet(person, other, "Alpha", "friend", createRng("c"), {
      cultureName: "Nordics",
    });
    expect(meet.body).toMatch(/Nordics/);

    const follow = narrateTieFollowUp(person, other, "Alpha", "rival", createRng("r"), {
      cultureName: "Nordics",
    });
    expect(follow.title).toMatch(/spar again/i);
    expect(follow.body).toMatch(/Nordics/);

    const skirmish = narrateSkirmish(person, other, "Alpha", createRng("s"), {
      cultureName: "Nordics",
      severe: true,
    });
    expect(skirmish.title).toMatch(/bloodies|skirmish/i);
    expect(skirmish.body).toMatch(/Nordics|Alpha|blood/);

    const talk = narrateDialogue(person, other, "Alpha", createRng("t"), {
      cultureName: "Nordics",
    });
    expect(talk.title).toMatch(/talk/i);
    expect(talk.body).toMatch(/:/);
  });

  it("falls back without culture or shock", () => {
    const work = narrateWork(person, "Alpha", createRng("plain"));
    expect(work.title).toMatch(/farmer/i);
    expect(work.body).toMatch(/local folk|Busy|labour|standing|diligence|pride/i);
    const flee = narrateFlee(person, "Alpha", "Beta", createRng("plain2"));
    expect(flee.title).toBe("Asha Ash flees Alpha");
  });
});
