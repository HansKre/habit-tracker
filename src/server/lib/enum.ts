/** Narrows an untrusted string to one of `values`, falling back when it is not a member. */
export function pickEnum<T extends string>(
  values: readonly T[],
  value: string | null | undefined,
  fallback: T,
): T {
  return values.find((candidate) => candidate === value) ?? fallback;
}
