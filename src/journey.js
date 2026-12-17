import { campaign } from "./threadwater.js";
import { threadwater, isSkiffBeat } from "./lark-geography.js";
import { award } from "./progress.js";
export const story = campaign(THREADWATER_SOURCE);
const { beats, scenes, promises } = story.data;
const worlds = { rain: 0, city: 1, salt: 2 };
const home = 2713;
export function destinationOf(i) {
  const b = beats[i];
  if (!b) return null;
  const orbit = b.zone === "origin" || b.zone === "cabin" || b.zone === "scope";
  const system = b.zone === "lamp" ? 2714 : b.zone === "origin" ? 2715 : home;
  const reality = worlds[b.zone] ?? (b.zone === "lamp" ? 2 : null);
  return {
    b,
    orbit,
    system,
    reality,
    site: isSkiffBeat(b) ? threadwater.bank : b.point,
  };
}
export async function commitBeat(api, next, j) {
  const s = api.state(), q = s.journey, i = q.choices.length;
  if (api.requirement(next)) throw Error("Position changed");
  const out = await story.act(q, j, next.b.zone);
  if (api.state() !== s || s.journey !== q || api.requirement(next))
    throw Error("Position changed");
  if (i === 27 && !(await api.save(true)))
    throw Error("Checkpoint unavailable. Resolve storage before choosing.");
  if (i === 10) await api.apply(i, j);
  s.journey = out.state;
  const xp = [0, 0, 150, 0, 200, 250, 0, 150, 0, 0, 250][i] ??
    (i === 28 ? 500 : 125);
  if (xp) award(s.profile, "chapter/" + i, xp);
  if (i !== 10) await api.apply(i, j);
  await api.save();
}
export function panel(api) {
  const el = document.createElement("dialog");
  el.id = "journey";
  el.style.cssText =
    "background:linear-gradient(120deg,#0a1923f5,#121b2af5);border:1px solid #a7c4cb66;border-radius:18px;color:#eff2ed;padding:24px;width:min(480px,88vw);max-height:80vh;overflow:auto;font:17px/1.6 system-ui";
  document.body.append(el);
  const text = (v, tag = "p") => {
    const p = document.createElement(tag);
    p.textContent = v;
    el.append(p);
    return p;
  };
  function button(label, action) {
    const b = text(label, "button");
    b.style.margin = "4px";
    b.onclick = async () => {
      if (el.inert) return;
      el.inert = true;
      try {
        await action();
      } catch (e) {
        text(e.message);
      } finally {
        el.inert = false;
      }
    };
  }
  function begin(title) {
    if (!el.open) {
      api.freeze();
      el.showModal();
    }
    el.replaceChildren();
    el.style.margin = innerWidth > 850 ? "auto 3vw 6vh auto" : "auto auto 2vh";
    text("KESTREL    /    " + title, "small").style.cssText =
      "color:#eabb86;letter-spacing:.13em";
  }
  el.onclose = api.resume;
  function log() {
    const s = api.state(),
      q = s.journey;
    begin("PASSENGER MANIFEST");
    for (const [key, result] of Object.entries(q.memory))
      text(key + "   ·   " + result);
    if (q.choices.length >= 17)
      promises.forEach((p, i) => {
        const v = q.promises[i];
        text(p.name, "h3");
        if (v !== -1) {
          text(p.choices[v]);
          text(story.data.returns[i][v]);
          return;
        }
        text(p.question);
        p.choices.forEach((label, j) =>
          button(label, async () => {
            q.promises[i] = j;
            award(s.profile, "promise/" + i, 125);
            await api.save();
            log();
          }),
        );
      });
    button("Return", show);
  }
  function show() {
    const s = api.state(),
      q = s.journey,
      i = q.choices.length,
      next = destinationOf(i),
      last = beats[i - 1];
    begin(
      next
        ? "CHAPTER " + String(next.b.chapter).padStart(2, "0")
        : "THE WORLD YOU LEAVE BEHIND",
    );
    if (last) text(q.memory[last.site]).style.color = "#a8cfc9";
    if (i >= 28) {
      text(beats[27].options[q.choices[27]].label, "h2");
      text(scenes[q.choices[27]]);
    }
    if (next) {
      const { b } = next;
      text(b.title, "h2");
      const why = api.requirement(next);
      text(b.site + "   /   " + b.actor, "strong");
      if (why) {
        text(why);
        button("Guide me", () => {
          el.close();
          api.guide(next);
        });
      } else {
        api.stage(next);
        text(b.line);
        if (i === 13)
          text(
            q.choices[8] === 0
              ? "The wheel is working. You can sacrifice it to save both sites."
              : "The station wheel is still broken.",
          );
        if (i === 27)
          text(
            "Your agreement and watch determine which futures remain open. A recovery save will be retained.",
          );
        story.choices(q.choices, i).forEach((j) =>
          button(b.options[j].label, async () => {
            if (i === 27) {
              begin("CONFIRM YOUR FUTURE");
              text(b.options[j].label, "h2");
              text(b.options[j].result);
              button("Commit decision", () => advance(j));
              button("Reconsider", show);
            } else await advance(j);
          }),
        );
        async function advance(j) {
          await commitBeat(api, next, j);
          show();
        }
      }
    } else {
      text("A GHOST ABOVE   /   End of the first voyage", "h3");
      text("Seven names. One empty line. Your survey continues.");
      const [name, hint, answer] = story.data.aftermath[s.law];
      const dest = api.aftermath();
      if (!dest) text(answer);
      else {
        text(hint);
        const reason = api.requirement(dest);
        if (reason) {
          text(reason);
          button("Guide me", () => {
            el.close();
            api.guide(dest);
          });
        } else
          button(name, async () => {
            if (api.requirement(dest)) throw Error("Position changed");
            award(s.profile, "after/" + s.law, 250);
            await api.save();
            show();
          });
      }
    }
    button("Manifest", log);
    button("Resume exploration", () => el.close());
    el.scrollTop = 0;
  }
  return show;
}
