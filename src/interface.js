import { character, skills, train, threshold } from "./progress.js";
import { hydrate, vault, unpack } from "./save.js";
import { initialHold } from "./hold.js";
import { initial } from "./state.js";

const panel = document.querySelector("#panel");
const contents = document.querySelector("#contents");
const warning = document.querySelector("#warning");
const show = (title, subtitle = "") => {
  panel.classList.toggle("home", title === "A Ghost Above");
  contents.replaceChildren();
  warning.textContent = "";
  const h = document.createElement("h2");
  h.textContent = title;
  contents.append(h);
  if (subtitle) line(subtitle);
  if (!panel.open) panel.showModal();
  contents.scrollTop = 0;
};
function line(str) {
  const el = document.createElement("p");
  el.textContent = str;
  contents.append(el);
  return el;
}
function button(label, fn) {
  const el = document.createElement("button");
  el.textContent = label;
  el.onclick = async () => {
    el.disabled = true;
    try {
      await fn();
    } catch (e) {
      warning.textContent = e.message;
    } finally {
      el.disabled = false;
    }
  };
  contents.append(el);
  return el;
}
function field(label, value, options) {
  const el = document.createElement(options ? "select" : "input");
  const row = line(label + "  ");
  if (options) for (const v of options) el.add(new Option(v, v));
  el.setAttribute("aria-label", label);
  el.value = value;
  row.append(el);
  return el;
}
export async function shell({
  start,
  freeze,
  resume,
  checkpoint,
  recover,
  objective,
  settings,
}) {
  let db,
    problem = "",
    slot,
    state;
  try {
    db = await vault();
  } catch {
    problem = "Storage unavailable. This session requires manual save export.";
  }
  function back() {
    panel.close();
    contents.replaceChildren();
    resume();
  }
  async function begin(id, s) {
    slot = id;
    state = s;
    try {
      await start(s);
    } catch (e) {
      state = null;
      throw e;
    }
    back();
  }
  async function save(manual = false) {
    if (!state || !db) return false;
    try {
      await db.write(slot, state, manual);
      return true;
    } catch (e) {
      problem = "Save failed. Export before leaving. " + e.message;
      warning.textContent = problem;
      return false;
    }
  }
  function transfer() {
    button("Export save", () => {
      checkpoint();
      const a = document.createElement("a");
      a.download = "ghost-" + slot + ".json";
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(state)], { type: "application/json" }),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
  }
  async function records() {
    let rows = [];
    if (db)
      for (const id of [1, 2, 3, 4])
        for (const row of await db.read(id)) {
          try {
            rows.push({
              id,
              at: row.at,
              origin: row.origin,
              manual: row.manual,
              s: unpack(row),
            });
          } catch {
            problem =
              "An unreadable checkpoint was skipped. Older valid saves are available when present.";
          }
        }
    return rows.sort((a, b) => b.at - a.at);
  }
  function summary({ s, id, at, manual, origin }) {
    return [
      id,
      s.profile.name,
      "Lv " + s.profile.level,
      s.seed,
      "S" + (s.id + 1),
      "ABC"[s.reality],
      Math.floor(s.elapsed / 60) + " min",
      origin ? "Before the decision" : manual ? "Manual" : "Auto",
      new Date(at).toLocaleString(),
    ].join(" · ");
  }
  function choose(rows, source) {
    show(
      "Choose a slot",
      "Choose an empty slot to keep existing saves.",
    );
    for (let id = 1; id <= 4; id++) {
      const taken = rows.find((v) => v.id === id);
      button(taken ? "Replace " + summary(taken) : "Empty slot " + id, () => {
        if(!taken)return begin(id,source);
        show('Replace this save?',summary(taken));
        button('Cancel',()=>choose(rows,source));
        button('Replace save',()=>begin(id,source));
      });
    }
    button("Back", home);
  }
  function create(rows, storyMode = false) {
    show(storyMode==="awakening"?"Kestrel":"New game");
    const name = field("Name", "Wayfarer"),
      seed = field("Universe", "Aster-17"),
      job = field("Background", "Surveyor", ["Surveyor", "Pilot", "Ecologist"]),
      mode = field("Difficulty", "Standard", ["Story", "Standard", "Frontier"]),
      reality = field("Reality", "A", storyMode ? ["A"] : ["A", "B", "C"]);
    if(storyMode==="awakening"){
      const details=document.createElement("details");
      const heading=document.createElement("summary");
      heading.textContent="Customize explorer";
      details.append(heading,...contents.querySelectorAll("p"));
      contents.append(details);
    }
    button("Begin expedition", () => {
      if (
        !name.value.trim() ||
        name.value.length > 40 ||
        !/^[\w-]{1,40}$/.test(seed.value)
      )
        throw Error(
          "Enter a name and a seed with 1–40 letters, numbers, dashes or underscores.",
        );
      const s = {
        ...initial(),
        seed: seed.value,
        reality: reality.selectedIndex,
        elapsed: 0,
        profile: character(name.value.trim(), job.value, mode.value),
        ...(storyMode==="awakening"?{hold:initialHold()}:{}),
        ...(storyMode
          ? {
              journey: {
                version: 1,
                choices: [],
                memory: {},
                promises: Array(7).fill(-1),
              },
              reality: 0,
            }
          : {}),
      };
      choose(rows, s);
    });
    button("Back", home);
  }
  async function home() {
    freeze(true);
    const rows = await records();
    show(
      "A Ghost Above",
      rows.length ? rows[0].s.profile.name : "One sky. Three histories.",
    );
    if (rows.length) button("Continue", () => begin(rows[0].id, rows[0].s));
    button("Awakening · Kestrel", () => create(rows, "awakening"));
    const alternatives=document.createElement("div");
    alternatives.className="alternatives";
    alternatives.append(button("New journey · The Signal", () => create(rows, true)),button("New game", () => create(rows)));
    contents.append(alternatives);
    button("Load game", () => {
      show("Flight records", problem);
      for (const v of rows) button(summary(v), () => begin(v.id, v.s));
      const file = document.createElement("input");
      file.type = "file";
      file.accept = ".json";
      file.onchange = async () => {
        try {
          if (file.files[0].size > 8000000) throw Error("Save exceeds 8 MB");
          choose(rows, hydrate(await file.files[0].text(), true));
        } catch (e) {
          warning.textContent = e.message;
        }
      };
      line("Import an exported save").append(file);
      try {
        const raw =
          localStorage.getItem("ghost/planetfall/2") ||
          localStorage.getItem("ghost/1");
        if (raw)
          button("Import Planetfall", () => choose(rows, hydrate(raw, true)));
      } catch {}
      button("Back", home);
    });
    button("Settings", () => options(home));
    button("Credits", () => {
      show(
        "Credits",
        "Luminary Labs · Nexus Engine · Nexus Factory · Three.js",
      );
      button("Back", home);
    });
    warning.textContent = problem;
  }
  function options(done) {
    show(
      "Settings",
      "Focus a control and press F or tap Use. Tab opens Controls. H inspects the panel, B walks the cabin, C raises the scope, V changes view. Drag to aim. W/S thrust, A/D strafe, Q/hold E roll, Space climbs, Ctrl descends, X brakes, Shift boosts. M map, J log, I gear, Esc pause.",
    );
    const quality = field("Graphics", settings.quality, ["Eco", "Full"]),
      audio = field("Sound", settings.sound, ["On", "Off"]),
      sensitivity = field("Sensitivity", settings.sensitivity, [
        "Low",
        "Normal",
        "High",
      ]),
      size = field("HUD", settings.hud, ["Normal", "Large"]),
      assist = field("Assist", settings.assist, ["Manual", "Stabilize"]);
    button("Apply", () => {
      Object.assign(settings, {
        quality: quality.value,
        sound: audio.value,
        sensitivity: sensitivity.value,
        hud: size.value,
        assist: assist.value,
      });
      document.body.classList.toggle("large", settings.hud === "Large");
      window.dispatchEvent(new Event("resize"));
      try {
        localStorage.setItem("ghost/settings", JSON.stringify(settings));
      } catch {}
      return done();
    });
  }
  function gear() {
    const p = state.profile;
    show(
      p.name + " · Level " + p.level,
      p.xp +
        " / " +
        threshold(p.level) +
        " XP · " +
        p.points +
        " points · " +
        p.background +
        " · " +
        p.funds +
        " credits",
    );
    for (const k of skills)
      button(k + " " + p.skills[k], () => {
        if (train(p, k)) {
          checkpoint();
          gear();
        }
      }).disabled = !p.points;
    line("Pack · Equipped " + p.equipped);
    for (const [k, v] of Object.entries(p.inventory))
      if (v > 0) {
        if (k.includes("/")) {
          line("Living sample · " + k);
          continue;
        }
        button(k + " × " + v, () => {
          if (k === "Medkit") {
            if (p.health < 100) {
              p.health = 100;
              p.inventory[k]--;
            }
          } else p.equipped = k;
          checkpoint();
          gear();
        });
      }
    line(
      "Health " +
        Math.round(p.health) +
        " · Hull " +
        Math.round(p.hull) +
        " · Drive " +
        Math.round(p.drive),
    );
    for (const [key, value] of Object.entries(p.relations))
      line(key + " · Standing " + value);
    for (const [key, value] of Object.entries(p.discoveries))
      line(value + " · " + key);
    button("Resume", back);
  }
  function applications(){
    show("Ship applications",objective());
    // Only offer actions that the current flight or cabin state supplies.
    const available=[...document.querySelectorAll("#actions button")];
    for(const item of available){
      const action=item.textContent.trim();
      if(/^(Star chart|CosmoScope|Lower scope|Journal|Replay message|Story|Survey|Shift to [ABC])$/.test(action)){
        button(action,()=>{back();item.click()});
      }
    }
    button("Engineering",()=>{
      show("Engineering",document.getElementById("stats").innerText||"Kestrel · Cabin power "+(state.hold?.power?"online":"offline"));
      button("Back",applications);
    });
    button("Crew & archives",gear);
    button("Back",pause);
  }
  function pause() {
    freeze();
    show("VerseConsole", objective());
    button("Resume", back);
    button("Character & inventory", gear);
    button("Save game", async () => {
      if (await checkpoint(true)) warning.textContent = "Saved";
      else warning.textContent = problem;
    });
    transfer();
    button("Settings", () => options(pause));
    if (!state.hold || state.hold.complete) button("Recover to ship", () => {
      recover();
      back();
    });
    button("Save and return to main menu", async () => {
      if (!(await checkpoint(true))) {
        warning.textContent = problem;
        return;
      }
      state = null;
      await home();
    });
    button("Ship applications", applications);
    button("Quit without saving", () => {
      show("Leave without saving?");
      button("Cancel",pause);
      button("Leave",()=>{
        state = null;
        return home();
      });
    });
  }
  panel.oncancel = (e) => {
    e.preventDefault();
    if (state) back();
  };
  return {
    home,
    pause,
    save,
    gear: () => {
      freeze();
      gear();
    },
    get ready() {
      return !!db;
    },
  };
}
