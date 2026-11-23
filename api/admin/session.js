const { getAdminConfig, sendJson, verifySession } = require("../_lib/admin-auth");

module.exports = function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return sendJson(response, 405, { error: "Method not allowed." });
  }

  const config = getAdminConfig();
  if (!config) return sendJson(response, 503, { error: "Admin sign-in is not configured." });
  if (!verifySession(request, config)) {
    return sendJson(response, 401, { error: "Sign-in required." });
  }

  return sendJson(response, 200, {
    email: config.email,
    phone: config.phone,
  });
};
