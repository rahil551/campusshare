// Thrown when nobody is signed in. The layout sends the browser to /login.
export class UnauthorizedError extends Error {
  constructor() {
    super('Not signed in');
    this.name = 'UnauthorizedError';
  }
}
