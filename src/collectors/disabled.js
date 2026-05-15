export const disabledCollector = (name, reason) => async () => ({
  collector: name,
  status: "disabled",
  repos: [],
  meta: {
    reason,
  },
});
