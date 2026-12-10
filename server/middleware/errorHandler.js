// One place that turns every error into the same JSON shape.
export default function errorHandler(error, req, res, next) {
  let status = error.status || 500;
  let message = error.message;
  let fields = error.fields;

  if (error.type === 'entity.parse.failed') {
    message = 'Request body is not valid JSON';
  } else if (error.name === 'ValidationError') {
    status = 400;
    message = 'Please check the highlighted fields';
    fields = Object.fromEntries(
      Object.entries(error.errors).map(([name, detail]) => [name, detail.message])
    );
  } else if (error.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${error.path}`;
  }

  if (status >= 500) {
    console.error(error);
    message = 'Something went wrong on the server';
  }

  res.status(status).json({ success: false, error: { message, fields } });
}
