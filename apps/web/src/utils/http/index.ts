export const http = (() => {
  return {
    statusInternalServerError: {
      code: 500,
      name: "internal-server-error",
    },
    statusConflict: {
      code: 409,
      name: "conflict",
    },
    statusNotFound: {
      code: 404,
      name: "not-found",
    },
  };
})();

const toStatus = (statusCode: number) => {
  return Object.entries(http).find(([_key, { code }]) => code === statusCode)?.[1];
};

export class HTTPError extends Error {
  statusCode: number;

  constructor(statusCode: number, options?: { cause: unknown }) {
    const { code, name } = toStatus(statusCode) ?? { code: statusCode, name: "unknown" };

    super(name, { ...options });

    this.statusCode = code;
    this.name = "HTTPError";
  }
}
