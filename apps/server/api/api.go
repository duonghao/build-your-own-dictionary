package api

import (
	"byod/server/httpx"
	"context"
	"errors"
	"log/slog"
	"net/http"
)

type HandlerFunc func(w http.ResponseWriter, r *http.Request) error

func Handle(h HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		err := h(w, r)
		if err == nil {
			return
		}

		ctx := r.Context()

		if errors.Is(err, httpx.ErrWrite) {
			slog.WarnContext(ctx, "write response", "err", err)
			return
		}

		if errors.Is(err, context.Canceled) && ctx.Err() != nil {
			slog.DebugContext(ctx, "request canceled", "err", err)
			return
		}

		p := problemFor(err)
		if p.Status >= http.StatusInternalServerError {
			slog.ErrorContext(ctx, "request failed", "err", err)
		} else {
			slog.DebugContext(ctx, "request rejected", "err", err)
		}

		if err := httpx.WriteProblem(w, p); err != nil {
			if errors.Is(err, httpx.ErrMarshal) {
				slog.ErrorContext(ctx, "write problem", "err", err)
				return
			}

			slog.WarnContext(ctx, "write problem", "err", err)
		}
	}
}
