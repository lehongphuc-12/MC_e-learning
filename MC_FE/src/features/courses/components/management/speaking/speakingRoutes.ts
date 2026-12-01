export const INSTRUCTOR_SPEAKING_ROUTES = {
  list: '/instructor/speaking-assignments',
  edit: (scriptId: number | string) => `/instructor/speaking-assignments/edit/${scriptId}`,
} as const;
