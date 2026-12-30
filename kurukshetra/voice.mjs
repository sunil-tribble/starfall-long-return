const captions = {
  start: "Welcome to Kurukshetra, Commander. The army awaits your orders.",
  challenge: "Arjuna and Karna stand face to face.",
  parried: "The arrow was cut down in midair!",
  arjunaWins: "Karna has fallen. Arjuna wins the duel.",
  karnaWins: "Arjuna has fallen. Karna wins the duel.",
  charge: "Sound the conch! All forces, advance!",
  move: "Orders received. The troops are on the move.",
  hold: "Stop here. Hold this position.",
  rally: "All companies, fall back.",
  attack: "There’s the target. Strike!",
  victory: "The day is ours, Commander.",
  defeat: "We must retreat. Save everyone you can.",
  citadel: "Commander! Our Citadel is under attack!",
  danger: "Enemy troops have entered our camp!",
  tier2: "Tier II is ready. We can summon our champion.",
  tier3: "Tier III is ready. The divine weapon is ours.",
  ore: "We need more ore to build.",
  relay: "Build another Relay to grow the army.",
  hero: "Our champion has joined the battle.",
  warning: "Brahmastra! Move the army out of the circle!",
  vishva: "Krishna has taken his cosmic form.",
  P13: "Arjuna has raised Gandiva!",
  K13: "Karna’s spear! Get out of the way!",
  P14: "Bhima’s mace is splitting the earth!",
  K14: "Duryodhana is striking back!",
  P15: "Get behind Yudhishthira’s shield!",
  K15: "Bhishma’s arrows! Shields up!",
  P18: "Abhimanyu is breaking the ring!",
  K18: "Drona has raised the Brahma Danda!",
  P19: "Ghatotkacha has lifted the boulders!",
  K19: "Dushasana is draining their strength!",
  P20: "Nakula is tending the wounded.",
  K20: "Shalya’s chariots charge!",
  P21: "Sahadeva calls the Seventh Star!",
  K21: "Shakuni has cast the dice!",
  P22: "Satyaki’s arrows reach the rear ranks!",
  K22: "Bhurishrava draws his blade!",
  P23: "Dhrishtadyumna has set the field ablaze!",
  K23: "Kripa has raised a circle of protection!",
  P24: "Shikhandi takes aim at their champions!",
  K24: "Jayadratha bars the way!",
  P25: "Drupada has shielded our troops!",
  K25: "Kritavarma’s archers are ready!",
  pandava: "The Pandavas stand ready. Send the builders to the mines.",
  kaurava: "The Kauravas are under your command. Defend the mines.",
  ending:
    "For the first time, no conch sounded. A few soldiers from both armies are coming home. Now we have to build them a city.",
};
const url = (p) => new URL(p, import.meta.url).href;
let channel,
  video,
  muted = false,
  until = 0,
  stamp = 0,
  timer;
function install() {
  channel = document.createElement("aside");
  channel.id = "saarthi";
  channel.setAttribute("role", "status");
  channel.innerHTML = `<style>
  #saarthi{position:fixed;z-index:40;pointer-events:none;display:flex;align-items:center;gap:14px;width:min(400px,75vw);top:88px;right:22px;background:linear-gradient(110deg,#111922fa,#0c1119de);color:#fff3d6;border:1px solid #d8ba8177;box-shadow:0 12px 32px #0005;text-align:left;padding:6px 12px 6px 6px;opacity:0;transform:translateY(-8px);transition:opacity .22s,transform .22s;box-sizing:border-box}
  #saarthi.on{transform:none;opacity:1}#saarthi video{width:86px;height:86px;object-fit:cover;position:static;flex-shrink:0;border:1px solid var(--banner);background:#111}
  #saarthi b{color:var(--banner);font:600 10px system-ui;letter-spacing:2px;text-transform:uppercase}
  #saarthi p{font:16px/1.28 Georgia,serif;margin:5px 0;letter-spacing:0;text-transform:none}
  #saarthi.brief{width:156px;right:5vw;top:auto;bottom:6vh;padding:3px}#saarthi.brief video{width:148px;height:148px}#saarthi.brief div{display:none}
  @media(max-width:800px),(max-height:550px){#saarthi{top:60px;right:5px;gap:7px;padding:3px;width:min(308px,72vw)}#saarthi video{width:50px;height:50px}#saarthi p{font-size:13px;margin:1px}#saarthi b{font-size:8px}#saarthi.brief{width:78px;bottom:auto;top:64px}#saarthi.brief video{width:70px;height:70px}}
  </style><video playsinline poster="${url("src/mission/command-link/sunil.jpg")}"></video><div><b></b><p></p></div>`;
  document.body.append(channel);
  video = channel.querySelector("video");
  // Leave headroom for weapon peaks while the adviser is speaking.
  video.volume = .76;
}
export function silence() {
  stamp++;
  until = 0;
  clearTimeout(timer);
  video?.pause();
  channel?.classList.remove("on");
}
export function mute(flag) {
  muted = flag;
  if (flag) silence();
}
export function say(key, side = 0, brief = false) {
  const urgent = /^[PK]1[345]$/.test(key) || ["challenge", "parried", "arjunaWins", "karnaWins", "victory", "defeat", "warning", "danger", "citadel", "vishva"].includes(key);
  if (muted || (!urgent && performance.now() < until && !brief)) return;
  if (!channel) install();
  silence();
  const current = stamp;
  until = performance.now() + (urgent ? 2700 : 2200);
  channel.style.setProperty("--banner", side ? "#ff9672" : "#85dafa");
  channel.querySelector("b").textContent = "Sunil  ·  " + (side ? "Kauravas" : "Pandavas");
  channel.querySelector("p").textContent = captions[key] ?? "";
  channel.className = (brief ? "brief " : "") + "on";
  const close = () => {
    if (current === stamp) timer = setTimeout(silence, 450);
  };
  video.onended = close;
  video.onerror = close;
  video.src = url("speech/" + key + ".mp4");
  video.play().catch(close);
}
