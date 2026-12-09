# Main mode (not active)

Everything here is for accounts: Auth0 login and data saved on the server. Nothing in the running app imports this folder, so none of it reaches visitors.

To turn Main mode on:

1. Complete the Atlas and Auth0 setup in the main README.
2. Wrap the app in `auth0-provider-with-history.jsx`.
3. Use `createAccountStore` from `account-store.js` in place of the guest store in `ItemContext.jsx`. It has the same functions.
4. Use `protected-route.jsx` for the logged-in pages and add `auth-nav.jsx` to the nav bar.

The app now runs on React 19. The installed `@auth0/auth0-react` 1.x only supports up to React 18, so upgrade it to 2.x when turning this on. Its options changed, so `auth0-provider-with-history.jsx` will need updating too.
