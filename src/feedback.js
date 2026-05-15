export const summarizeOutcomes = (outcomes) => {
  const summary = {
    total: outcomes.length,
    keptCompounding: 0,
    hypeOnly: 0,
    maintainerActive: 0,
    mergedPrsRecently: 0,
    overcrowded: 0,
    stale: 0,
  };

  for (const outcome of outcomes) {
    if (outcome.keptCompounding) {
      summary.keptCompounding += 1;
    }
    if (outcome.hypeOnly) {
      summary.hypeOnly += 1;
    }
    if (outcome.maintainerActive) {
      summary.maintainerActive += 1;
    }
    if (outcome.mergedPrsRecently) {
      summary.mergedPrsRecently += 1;
    }
    if (outcome.overcrowded) {
      summary.overcrowded += 1;
    }
    if (outcome.stale) {
      summary.stale += 1;
    }
  }

  const lessons = [];

  if (summary.hypeOnly > 0) {
    lessons.push("raise the weight on repo-health signals before trusting attention");
  }
  if (summary.stale > 0) {
    lessons.push("tighten the pushed-recently window");
  }
  if (summary.overcrowded > 0) {
    lessons.push("lower the hard star cap or raise crowd penalties");
  }
  if (summary.keptCompounding > 0 && summary.maintainerActive > 0) {
    lessons.push("maintainer activity and compounding look worth keeping in the loop");
  }

  return {
    ...summary,
    lessons,
  };
};
