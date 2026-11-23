const { clearSessionCookie, sendJson } = require("../_lib/admin-auth");

module.exports = function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "Method not allowed." });
  }

  clearSessionCookie(response, request);
  return sendJson(response, 200, { ok: true });
};
