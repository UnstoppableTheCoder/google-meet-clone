export const getInitials = (username: string) =>
  username
    .trim()
    .split(/\s+/)
    .map((name) => name[0]!.toUpperCase())
    .join("");
