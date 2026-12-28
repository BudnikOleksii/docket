/** For OpenAPI: every route that writes needs it. */
export const REQUEST_HEADER = {
  name: 'X-Docket-Request',
  required: true,
  enum: ['1'],
  description: 'A page of another origin cannot send it',
};
