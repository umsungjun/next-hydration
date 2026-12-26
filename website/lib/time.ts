export const formatTime = (date: Date): string =>
  date.toLocaleTimeString('en-GB');

/** Read once, because React renders a component again after a mismatch and the clock moves on. */
export const loadedAt = formatTime(new Date());
