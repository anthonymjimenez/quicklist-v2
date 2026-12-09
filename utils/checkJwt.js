const jwksRsa = require("jwks-rsa");
const { expressjwt } = require("express-jwt");

// Built on first use so a missing setting fails closed on protected routes
// without taking down the public ones. Tests can supply their own key, which
// replaces only where the key comes from; every other check stays real.
const createCheckJwt = ({ secret } = {}) => {
  let middleware;

  return (req, res, next) => {
    if (!middleware) {
      const { AUTH0_DOMAIN: domain, AUTH0_AUDIENCE: audience } = process.env;
      if (!domain || !audience) {
        return next(new Error("AUTH0_DOMAIN and AUTH0_AUDIENCE must be set"));
      }
      middleware = expressjwt({
        secret:
          secret ||
          jwksRsa.expressJwtSecret({
            cache: true,
            rateLimit: true,
            jwksRequestsPerMinute: 5,
            jwksUri: `https://${domain}/.well-known/jwks.json`,
          }),
        audience,
        issuer: `https://${domain}/`,
        algorithms: ["RS256"],
      });
    }
    return middleware(req, res, next);
  };
};

exports.createCheckJwt = createCheckJwt;
