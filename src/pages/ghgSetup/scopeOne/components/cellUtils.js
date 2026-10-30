// Dropdown ids are numbers in the options, strings in saved rows — Angular compares with `==`.
// eslint-disable-next-line eqeqeq
export const sameId = (a, b) => a !== '' && a !== null && a !== undefined && a == b;

/** Angular's `dropdownValue` pipe: option name for an id, '' when not found. */
export const nameOf = (options = [], id) => options.find((o) => sameId(o.id, id))?.name ?? '';

/** Angular's `number:'1.2-2'` pipe for values; 0/empty are shown as-is. */
export const fmtValue = (v) =>
  v ? Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : v;
