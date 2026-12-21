package api

import (
	"context"
	"log/slog"
	"os"
)

type RequestHandler struct {
	slog.Handler
}

func (h *RequestHandler) Handle(
	ctx context.Context,
	r slog.Record,
) error {
	if requestAttr, ok := FromRequestCtx(ctx); ok {
		r.AddAttrs(slog.String("request_id", requestAttr.requestID.String()))
		r.AddAttrs(slog.String("method", requestAttr.method))
		r.AddAttrs(slog.String("path", requestAttr.path))
	}

	return h.Handler.Handle(ctx, r)
}

func (h *RequestHandler) Enabled(
	ctx context.Context,
	level slog.Level,
) bool {
	return h.Handler.Enabled(ctx, level)
}

func (h *RequestHandler) WithAttrs(attrs []slog.Attr) slog.Handler {
	return &RequestHandler{
		Handler: h.Handler.WithAttrs(attrs),
	}
}

func (h *RequestHandler) WithGroup(name string) slog.Handler {
	return &RequestHandler{
		Handler: h.Handler.WithGroup(name),
	}
}

func NewLogger(level slog.Level) *slog.Logger {
	jsonHandler := slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: level})

	handler := &RequestHandler{
		Handler: jsonHandler,
	}

	return slog.New(handler)
}
