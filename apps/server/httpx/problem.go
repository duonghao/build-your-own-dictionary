package httpx

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"net/http"
)

// Problem Details for HTTP APIs (RFC 9457)
type Problem struct {
	Type       string         `json:"type"`
	Status     int            `json:"status"`
	Title      string         `json:"title"`
	Detail     string         `json:"detail,omitzero"`
	Instance   string         `json:"instance,omitzero"`
	Extensions map[string]any `json:",embed"`
}

func NewProblem(status int, detail string) Problem {
	return Problem{
		Type:   "about:blank",
		Status: status,
		Title:  http.StatusText(status),
		Detail: detail,
	}
}

var fallbackProblem = mustMarshal(NewProblem(http.StatusInternalServerError, ""))

func mustMarshal(p Problem) []byte {
	b, err := json.Marshal(p)
	if err != nil {
		panic(err)
	}
	return b
}

func WriteProblem(w http.ResponseWriter, problem Problem) error {
	h := w.Header()
	h.Set("Content-Type", "application/problem+json")
	h.Set("X-Content-Type-Options", "nosniff")

	b, err := json.Marshal(problem, jsontext.AllowInvalidUTF8(true))
	if err != nil {
		marshalErr := fmt.Errorf("httpx.WriteProblem: %w: %v", ErrMarshal, err)
		return errors.Join(marshalErr, write(w, http.StatusInternalServerError, fallbackProblem))
	}

	return write(w, problem.Status, b)
}
