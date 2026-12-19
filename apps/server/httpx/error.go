package httpx

import (
	"errors"
	"strconv"
)

var ErrMarshal = errors.New("marshal response")
var ErrWrite = errors.New("write response")

type RequestError struct {
	Status  int
	Message string
	Err     error
}

func (e *RequestError) Error() string {
	s := strconv.Itoa(e.Status)
	if e.Message != "" {
		s += ": " + e.Message
	}
	if e.Err != nil {
		s += ": " + e.Err.Error()
	}
	return s
}

func (e *RequestError) Unwrap() error { return e.Err }

func newRequestError(status int, message string, err error) error {
	return &RequestError{Status: status, Message: message, Err: err}
}
