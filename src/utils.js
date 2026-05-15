export const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, value));

export const round = (value) => Math.round(value * 10) / 10;

export const triangular = (value, min, peak, max) => {
  if (typeof value !== "number" || value <= min || value >= max) {
    return 0;
  }
  if (value === peak) {
    return 100;
  }
  if (value < peak) {
    return clamp(((value - min) / (peak - min)) * 100);
  }
  return clamp(((max - value) / (max - peak)) * 100);
};

export const inverseScale = (value, ceiling) => {
  if (typeof value !== "number") {
    return 0;
  }
  return clamp(100 - (value / ceiling) * 100);
};

export const ratio = (value, ceiling) => {
  if (typeof value !== "number" || value <= 0 || ceiling <= 0) {
    return 0;
  }
  return clamp((value / ceiling) * 100);
};

export const weightedAverage = (parts) => {
  const totalWeight = parts.reduce((sum, [, weight]) => sum + weight, 0);
  if (totalWeight === 0) {
    return 0;
  }

  const total = parts.reduce((sum, [score, weight]) => sum + score * weight, 0);
  return clamp(total / totalWeight);
};

export const bucket = (score) => {
  if (score >= 50) {
    return "act-now";
  }
  if (score >= 30) {
    return "watch";
  }
  return "not-now";
};
