package api

import (
	"byod/server/apperr"
	"byod/server/httpx"
	"errors"
	"net/http"
)

var problems = map[apperr.Code]httpx.Problem{
	apperr.Invalid:      httpx.NewProblem("/problems/validation-error", http.StatusUnprocessableEntity, "the request is invalid"),
	apperr.NotFound:     httpx.NewDefaultProblem(http.StatusNotFound, "the resource was not found"),
	apperr.Conflict:     httpx.NewProblem("/problems/conflict", http.StatusConflict, "the resource conflicts with existing state"),
	apperr.Unauthorized: httpx.NewDefaultProblem(http.StatusUnauthorized, "authentication is required"),
	apperr.Internal:     httpx.NewDefaultProblem(http.StatusInternalServerError, "an internal error occurred"),
}

func problemFor(err error) httpx.Problem {
	var he *httpx.RequestError
	if errors.As(err, &he) {
		return httpx.NewDefaultProblem(he.Status, he.Message)
	}

	code := apperr.CodeOf(err)

	p, ok := problems[code]
	if !ok || code == apperr.Internal {
		return problems[apperr.Internal]
	}

	if m := apperr.MessageOf(err); m != "" {
		p.Detail = m
	}

	if vs := apperr.ViolationsOf(err); len(vs) > 0 {
		p.Extensions = map[string]any{"errors": toFieldErrors(vs)}
	}

	return p
}

type fieldError struct {
	Pointer string               `json:"pointer"`
	Code    apperr.ViolationCode `json:"code"`
	Detail  string               `json:"detail"`
	Params  map[string]any       `json:"params,omitzero"`
}

func toFieldErrors(vs []apperr.Violation) []fieldError {
	out := make([]fieldError, len(vs))
	for i, v := range vs {
		out[i] = fieldError{
			Pointer: "#/" + v.Field,
			Code:    v.Code,
			Detail:  v.Message,
			Params:  v.Params,
		}
	}
	return out
}
