# Main mode (not active)

Everything here is for accounts: Auth0 login and data saved on the server. Nothing in the running app imports this folder, so none of it reaches visitors.

To turn Main mode on:

1. Complete the Atlas and Auth0 setup in the main README.
2. Wrap the app in `auth0-provider-with-history.jsx`.
3. Use `createAccountStore` from `account-store.js` in place of the guest store in `state/app-state.jsx`. It has the same functions.
4. Use `protected-route.jsx` for the logged-in pages and add `auth-nav.jsx` to the nav bar.

This code hasn't been updated for the current packages, so do these first:

- `npm install @auth0/auth0-react@2`, then update `auth0-provider-with-history.jsx` for its new options.
- Replace `useHistory` there with `useNavigate`, and rewrite `protected-route.jsx` as a wrapper for a route's `element`. The app now uses React Router 8.
