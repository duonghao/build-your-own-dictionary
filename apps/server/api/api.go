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

		var p httpx.Problem
		switch {
		case errors.Is(err, httpx.ErrWrite):
			slog.WarnContext(ctx, "write response", "err", err, "method", r.Method, "path", r.URL.Path)
			return
		case errors.Is(err, context.Canceled) && ctx.Err() != nil:
			slog.DebugContext(ctx, "request canceled", "err", err, "method", r.Method, "path", r.URL.Path)
			return
		case errors.Is(err, httpx.ErrMarshal):
			slog.ErrorContext(ctx, "marshal response", "err", err, "method", r.Method, "path", r.URL.Path)
			p = httpx.NewProblem(http.StatusInternalServerError, defaultMessages[apperr.Internal])
		default:
			p = problemFor(err)
			if p.Status >= http.StatusInternalServerError {
				slog.ErrorContext(ctx, "request failed", "err", err, "method", r.Method, "path", r.URL.Path)
			} else {
				slog.DebugContext(ctx, "request rejected", "err", err, "method", r.Method, "path", r.URL.Path)
			}
		}

		err = httpx.WriteProblem(w, p)
		if errors.Is(err, httpx.ErrMarshal) {
			slog.ErrorContext(ctx, "marshal problem", "err", err, "method", r.Method, "path", r.URL.Path)
			err = httpx.WriteProblem(w, httpx.NewProblem(http.StatusInternalServerError, defaultMessages[apperr.Internal]))
		}
		if err != nil {
			slog.WarnContext(ctx, "write problem", "err", err, "method", r.Method, "path", r.URL.Path)
		}
	}
}

var statuses = map[apperr.Code]int{
	apperr.Invalid:      http.StatusBadRequest,
	apperr.NotFound:     http.StatusNotFound,
	apperr.Conflict:     http.StatusConflict,
	apperr.Unauthorized: http.StatusUnauthorized,
	apperr.Internal:     http.StatusInternalServerError,
}

var defaultMessages = map[apperr.Code]string{
	apperr.Invalid:      "the request is invalid",
	apperr.NotFound:     "the resource was not found",
	apperr.Conflict:     "the resource conflicts with existing state",
	apperr.Unauthorized: "authentication is required",
	apperr.Internal:     "an internal error occurred",
}

func problemFor(err error) httpx.Problem {
	var he *httpx.RequestError
	if errors.As(err, &he) {
		return httpx.NewProblem(he.Status, he.Message)
	}

	code := apperr.CodeOf(err)

	status, ok := statuses[code]
	if !ok {
		code = apperr.Internal
		status = http.StatusInternalServerError
	}

	message := defaultMessages[code]
	if code != apperr.Internal {
		if m := apperr.MessageOf(err); m != "" {
			message = m
		}
	}

	return httpx.NewProblem(status, message)
}
