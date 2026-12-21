export const StatusNoContent = 204;
export const StatusNotFound = 404;
export const StatusConflict = 409;
export const StatusInternalServerError = 500;

export const statusText = (code: number) => {
  switch (code) {
    case StatusNoContent:
      return "No Content";
    case StatusNotFound:
      return "Not Found";
    case StatusConflict:
      return "Conflict";
    case StatusInternalServerError:
      return "Internal Server Error";
    default:
      return "";
  }
};

export class HTTPError extends Error {
  statusCode: number;

  constructor(statusCode: number, options?: { cause: unknown }) {
    super(statusText(statusCode), { ...options });

    this.statusCode = statusCode;
    this.name = "HTTPError";
  }
}
