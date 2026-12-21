package api

import (
	"context"

	"github.com/google/uuid"
)

type RequestAttr struct {
	requestID uuid.UUID
	method    string
	path      string
}

type key string

var requestKey key

func NewRequestCtx(ctx context.Context, requestAttr RequestAttr) context.Context {
	return context.WithValue(ctx, requestKey, requestAttr)
}

func FromRequestCtx(ctx context.Context) (RequestAttr, bool) {
	v, ok := ctx.Value(requestKey).(RequestAttr)
	return v, ok
}
