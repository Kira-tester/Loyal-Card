const crypto = require("crypto");

const SESSION_COOKIE = "admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
const REQUIRED_ENV = [
  "ADMIN_USERNAME",
  "ADMIN_EMAIL",
  "ADMIN_PHONE",
  "ADMIN_SESSION_SECRET",
];

function getAdminConfig() {
  const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
  if (!process.env.ADMIN_PASSWORD_HASH && !process.env.ADMIN_PASSWORD) {
    missing.push("ADMIN_PASSWORD_HASH");
  }
  if (missing.length) {
    console.error(`Admin authentication is missing environment variables: ${missing.join(", ")}`);
    return null;
  }
  if (Buffer.byteLength(process.env.ADMIN_SESSION_SECRET) < 32) {
    console.error("ADMIN_SESSION_SECRET must be at least 32 bytes.");
    return null;
  }
  return {
    username: process.env.ADMIN_USERNAME,
    password: process.env.ADMIN_PASSWORD,
    passwordHash: process.env.ADMIN_PASSWORD_HASH,
    email: process.env.ADMIN_EMAIL,
    phone: process.env.ADMIN_PHONE,
    sessionSecret: process.env.ADMIN_SESSION_SECRET,
  };
}

function constantTimeEqual(leftValue, rightValue) {
  const left = Buffer.from(leftValue);
  const right = Buffer.from(rightValue);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function verifyPassword(password, config) {
  if (config.passwordHash) {
    const parts = config.passwordHash.split("$");
    if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;

    const iterations = Number(parts[1]);
    const salt = Buffer.from(parts[2], "base64");
    const expected = Buffer.from(parts[3], "base64");
    if (!Number.isSafeInteger(iterations) || iterations < 100000 || iterations > 1000000
      || !salt.length || !expected.length) return false;

    const actual = crypto.pbkdf2Sync(password, salt, iterations, expected.length, "sha256");
    return constantTimeEqual(actual.toString("base64"), expected.toString("base64"));
  }

  return Boolean(config.password) && constantTimeEqual(password, config.password);
}

function createSessionToken(username, secret) {
  const payload = Buffer.from(JSON.stringify({
    username,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  })).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function getCookieValue(request, name) {
  const cookieHeader = request.headers.cookie || "";
  const cookie = cookieHeader.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return cookie ? cookie.slice(name.length + 1) : "";
}

function verifySession(request, config) {
  const token = getCookieValue(request, SESSION_COOKIE);
  const separator = token.lastIndexOf(".");
  if (separator <= 0) return false;

  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expectedSignature = crypto.createHmac("sha256", config.sessionSecret)
    .update(payload).digest("base64url");
  if (!constantTimeEqual(signature, expectedSignature)) return false;

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return session.username === config.username
      && Number.isSafeInteger(session.expiresAt)
      && session.expiresAt > Math.floor(Date.now() / 1000);
  } catch (error) {
    return false;
  }
}

function isSecureRequest(request) {
  return request.headers["x-forwarded-proto"] === "https" || process.env.NODE_ENV === "production";
}

function setSessionCookie(response, request, token) {
  const secure = isSecureRequest(request) ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}${secure}`,
  );
}

function clearSessionCookie(response, request) {
  const secure = isSecureRequest(request) ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0${secure}`,
  );
}

function sendJson(response, status, body) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.status(status).json(body);
}

module.exports = {
  clearSessionCookie,
  createSessionToken,
  getAdminConfig,
  sendJson,
  setSessionCookie,
  verifySession,
  constantTimeEqual,
  verifyPassword,
};
