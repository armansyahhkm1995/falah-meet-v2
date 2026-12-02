// Envelope response sesuai SOP backend common §6.3 (Node.js: camelCase).
export const sendData = (req, res, data, httpStatus = 200) =>
  res.status(httpStatus).json({ success: true, data, meta: { requestId: req.requestId } });

export const sendError = (req, res, error) =>
  res.status(error.httpStatus).json({
    success: false,
    error: { code: error.code, message: error.message, ...(error.details && { details: error.details }) },
    meta: { requestId: req.requestId },
  });
