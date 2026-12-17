package httpx

import (
	"encoding/json/v2"
	"errors"
	"fmt"
	"net/http"
	"strconv"
)

var ErrMarshal = errors.New("marshal response")
var ErrWrite = errors.New("write response")

func WriteJSON[T any](w http.ResponseWriter, statusCode int, body T) error {
	b, err := json.Marshal(body)
	if err != nil {
		return fmt.Errorf("%w: %v", ErrMarshal, err)
	}

	w.Header().Set("Content-Type", "application/json")

	return write(w, statusCode, b)
}

// Problem Details for HTTP APIs (RFC 9457)
type Problem struct {
	Type       string         `json:"type"`
	Status     int            `json:"status"`
	Title      string         `json:"title"`
	Detail     string         `json:"detail,omitzero"`
	Instance   string         `json:"instance,omitzero"`
	Extensions map[string]any `json:",inline"`
}

func WriteProblem(w http.ResponseWriter, problem Problem) error {
	b, err := json.Marshal(problem)
	if err != nil {
		return fmt.Errorf("%w: %v", ErrMarshal, err)
	}

	h := w.Header()
	h.Set("Content-Type", "application/problem+json")
	h.Set("X-Content-Type-Options", "nosniff")

	return write(w, problem.Status, b)
}

func write(w http.ResponseWriter, statusCode int, b []byte) error {
	w.Header().Set("Content-Length", strconv.Itoa(len(b)))
	w.WriteHeader(statusCode)

	_, err := w.Write(b)
	if err != nil {
		return fmt.Errorf("%w: %v", ErrWrite, err)
	}

	return nil
}

func ReadJSON[T any](r *http.Request) (T, error) {
	var v T

	err := json.UnmarshalRead(r.Body, &v)

	return v, err
}
