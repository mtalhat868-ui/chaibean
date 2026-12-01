/**
 * Public responses only include messages we wrote for 4xx and 503.
 * Unexpected 500s are logged server-side and replaced with a generic message.
 */
function sendPublicError(res, err, fallback) {
  const status = Number(err && err.status) || 500;
  if (status >= 500) {
    if (status !== 503) {
      console.error(fallback, err && err.message ? err.message : err);
    }
    const message = status === 503 && err && typeof err.message === "string" && err.message
      ? err.message
      : fallback;
    return res.status(status).json({ message });
  }
  return res.status(status).json({
    message: err && typeof err.message === "string" && err.message ? err.message : fallback,
  });
}

module.exports = { sendPublicError };
