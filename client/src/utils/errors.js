// An error whose message is written for the person using the app.
export class UserFacingError extends Error {}

export const describeError = (error) => {
  if (error instanceof UserFacingError) return error.message;
  if (error?.response?.data?.error) return error.response.data.error;
  if (error?.response) return "Something went wrong. Please try again.";
  return "Couldn't reach Quicklist. Check your connection and try again.";
};
