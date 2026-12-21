package api

import (
	"log/slog"
	"net/http"

	"github.com/google/uuid"
)

func RequestMiddleware(next http.Handler) http.Handler {
	fn := func(w http.ResponseWriter, r *http.Request) {
		xRequestID := r.Header.Get("X-Request-ID")
		requestID, err := uuid.Parse(xRequestID)

		if err != nil {
			requestID = uuid.New()
		}

		r = r.WithContext(NewRequestCtx(r.Context(), RequestAttr{
			requestID: requestID,
			method:    r.Method,
			path:      r.URL.Path,
		}))

		w.Header().Set("X-Request-ID", requestID.String())

		next.ServeHTTP(w, r)
	}

	return http.HandlerFunc(fn)
}

func RecoverMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if err := recover(); err != nil {
				// Re-panic on http.ErrAbortHandler so net/http handles intentional aborts properly
				if err == http.ErrAbortHandler {
					panic(err)
				}

				slog.ErrorContext(r.Context(), "panic", "err", err)

				http.Error(
					w,
					http.StatusText(http.StatusInternalServerError),
					http.StatusInternalServerError,
				)
			}
		}()

		next.ServeHTTP(w, r)
	})
}
