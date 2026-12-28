// Local calendar dates keep the same study day across daylight-saving changes.
export function dayNumber(date = new Date()) {
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
}

export function weekStats({ days, goal }, today) {
  const start = today - ((today + 3) % 7);
  const active = new Set(days.filter((day) => day <= today));
  const week = Array.from({ length: 7 }, (_, i) => ({
    day: start + i,
    studied: active.has(start + i),
  }));
  let streak = 0;
  const end = active.has(today) ? today : today - 1;
  while (active.has(end - streak)) streak++;
  const count = week.filter((d) => d.studied).length;
  return { week, count, streak, reached: count >= goal };
}

const storageKey = (user) => "codnivo:study:v1:" + user;
export function readStudy(user) {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(storageKey(user)));
  } catch {}
  return {
    goal: [1, 2, 3, 4, 5, 6, 7].includes(data?.goal) ? data.goal : 3,
    days: Array.isArray(data?.days) ? data.days.filter(Number.isInteger) : [],
    reviews:
      data?.reviews && typeof data.reviews === "object" ? data.reviews : {},
    path: typeof data?.path === "string" ? data.path : "",
  };
}

export function saveStudy(user, data) {
  try {
    localStorage.setItem(storageKey(user), JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

// A miss returns to the front of the queue. Repeating an answer on the same
// day cannot skip the next interval.
export function updateStudy(previous, attempts = {}, today = dayNumber()) {
  const days = [...new Set([...previous.days, today])];
  const reviews = { ...previous.reviews };
  for (const [id, correct] of Object.entries(attempts)) {
    const prior = reviews[id];
    const old = Number.isInteger(prior?.level) ? prior.level : 0;
    const level = correct
      ? Math.min(5, Math.max(1, old + (prior?.day === today ? 0 : 1)))
      : 0;
    reviews[id] = {
      level,
      day: today,
      due: today + [0, 1, 3, 7, 14, 30][level],
    };
  }
  return { ...previous, days, reviews };
}

export function recordStudy(user, attempts) {
  saveStudy(user, updateStudy(readStudy(user), attempts));
}

function reviewRank(item, review, today) {
  if (review) return review.level === 0 ? 0 : review.due <= today ? 1 : 5;
  if (item.missed) return 0;
  return item.studied ? 2 : item.current ? 3 : 4;
}

// The dashboard needs only a count. Build and sort the queue when practice starts.
export function dueCount(bank, reviews, today) {
  let due = 0;
  for (const item of bank) {
    if (reviewRank(item, reviews[item.id], today) < 2) due++;
  }
  return due;
}

export function practiceQueue(bank, reviews, today) {
  // Prioritize missed and overdue items, then topics the learner has studied.
  return bank
    .map((item, index) => {
      const review = reviews[item.id];
      const rank = reviewRank(item, review, today);
      return { item, rank, due: review?.due ?? today, index };
    })
    .sort((a, b) => a.rank - b.rank || a.due - b.due || a.index - b.index);
}
