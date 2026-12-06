import { levelFromXP, defaultGame as cfg } from "../src/config/game";
const rows = [];
for (const label of ["Regolare", "Moderato", "Con pause"]) {
  let xp = 0,
    zeni = 0,
    weekly = 0,
    daily = 0,
    month = "",
    monthlyCount = 0,
    monthlyTarget = 8,
    monthlyClaimed = false,
    weekCount = 0;
  const attendance =
    label === "Regolare"
      ? [0, 1, 3, 4]
      : label === "Moderato"
        ? [0, 3, 4]
        : [0, 3];
  const sportsXP =
    label === "Regolare" ? 175 : label === "Moderato" ? 150 : 125;
  const award = (amount: number, sport = false) => {
    const actual = Math.max(
      0,
      Math.min(amount, cfg.dailyCap - daily, cfg.weeklyCap - weekly),
    );
    xp += actual;
    daily += actual;
    weekly += actual;
    if (sport) zeni += Math.floor(actual / 5);
  };
  for (let day = 0; day < 3640; day++) {
    const date = new Date(2027, 0, 4 + day),
      weekday = day % 7,
      currentMonth = date.getFullYear() + "-" + date.getMonth();
    daily = 0;
    if (weekday === 0) {
      weekly = 0;
      weekCount = 0;
    }
    if (month !== currentMonth) {
      month = currentMonth;
      monthlyCount = 0;
      monthlyClaimed = false;
      monthlyTarget = Math.min(
        cfg.monthlyTargetCap,
        cfg.monthlyTargetBase + Math.floor(levelFromXP(xp).level / 10) * 2,
      );
    }
    const attends =
      attendance.includes(weekday) &&
      (label !== "Con pause" || Math.floor(day / 7) % 8 !== 7);
    if (attends) {
      award(sportsXP, true);
      weekCount++;
      monthlyCount++;
      if (weekCount === 4) award(cfg.week);
      award(cfg.dailyMission);
      if (monthlyCount >= monthlyTarget && !monthlyClaimed) {
        award(cfg.monthlyMission);
        monthlyClaimed = true;
      }
    }
    if (weekday < (label === "Regolare" ? 7 : label === "Moderato" ? 5 : 3))
      award(cfg.nutrition);
    if (![0, 1, 3, 4].includes(weekday)) award(cfg.rest);
    if ([364, 728, 1092, 1820, 3640].includes(day + 1))
      rows.push({
        profilo: label,
        anni_52_settimane: (day + 1) / 364,
        xp,
        livello: levelFromXP(xp).level,
        zeniSportivi: zeni,
      });
  }
}
console.table(rows);
console.log(
  "Modello deterministico: limiti giornalieri e settimanali, missioni e riposo inclusi. Nessun record, acquisto o decadimento (disattivato per default). Le soglie più alte richiedono decenni: proposta da ricalibrare, non promessa di progressione.",
);
