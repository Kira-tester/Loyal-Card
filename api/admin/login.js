const {
  createSessionToken,
  getAdminConfig,
  sendJson,
  setSessionCookie,
  verifyPassword,
} = require("../_lib/admin-auth");

module.exports = function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "Method not allowed." });
  }

  const config = getAdminConfig();
  if (!config) return sendJson(response, 503, { error: "Admin sign-in is not configured." });
  if (!request.body || typeof request.body.username !== "string" || typeof request.body.password !== "string") {
    return sendJson(response, 400, { error: "Enter a username and password." });
  }

  const validUsername = constantTimeEqual(request.body.username, config.username);
  const validPassword = verifyPassword(request.body.password, config);
  if (!validUsername || !validPassword) {
    return sendJson(response, 401, { error: "Incorrect username or password." });
  }

  setSessionCookie(response, request, createSessionToken(config.username, config.sessionSecret));
  return sendJson(response, 200, { ok: true });
};
