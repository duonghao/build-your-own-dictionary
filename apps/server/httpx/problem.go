package httpx

import (
	"encoding/json/v2"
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
	Extensions map[string]any `json:",inline"`
}

func NewProblem(status int, detail string) Problem {
	return Problem{
		Type:   "about:blank",
		Status: status,
		Title:  http.StatusText(status),
		Detail: detail,
	}
}

func WriteProblem(w http.ResponseWriter, problem Problem) error {
	b, err := json.Marshal(problem)
	if err != nil {
		return fmt.Errorf("httpx.WriteProblem: %w: %v", ErrMarshal, err)
	}

	h := w.Header()
	h.Set("Content-Type", "application/problem+json")
	h.Set("X-Content-Type-Options", "nosniff")

	return write(w, problem.Status, b)
}
