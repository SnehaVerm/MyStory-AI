const errorMiddleware = (err, req, res, next) => {
  console.error(err.message);

  if (res.headersSent) {
    return next(err);
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Email already registered"
    });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Invalid input data"
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.status
      ? err.message
      : "Internal server error"
  });
};

export default errorMiddleware;