package api

import (
	"byod/server/apperr"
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

var problems = map[apperr.Code]httpx.Problem{
	apperr.Invalid:      httpx.NewProblem(http.StatusBadRequest, "the request is invalid"),
	apperr.NotFound:     httpx.NewProblem(http.StatusNotFound, "the resource was not found"),
	apperr.Conflict:     httpx.NewProblem(http.StatusConflict, "the resource conflicts with existing state"),
	apperr.Unauthorized: httpx.NewProblem(http.StatusUnauthorized, "authentication is required"),
	apperr.Internal:     httpx.NewProblem(http.StatusInternalServerError, "an internal error occurred"),
}

func problemFor(err error) httpx.Problem {
	var he *httpx.RequestError
	if errors.As(err, &he) {
		return httpx.NewProblem(he.Status, he.Message)
	}

	code := apperr.CodeOf(err)

	p, ok := problems[code]
	if !ok || code == apperr.Internal {
		return problems[apperr.Internal]
	}

	if m := apperr.MessageOf(err); m != "" {
		p.Detail = m
	}

	return p
}
