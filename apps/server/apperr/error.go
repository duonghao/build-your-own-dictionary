package apperr

import "errors"

type Code string

const (
	Invalid      Code = "invalid"
	NotFound     Code = "not_found"
	Conflict     Code = "conflict"
	Unauthorized Code = "unauthorized"
	Internal     Code = "internal"
)

type ViolationCode string

const (
	ViolationRequired ViolationCode = "required"
	ViolationTooLong  ViolationCode = "too_long"
	ViolationTaken    ViolationCode = "taken"
)

type Violation struct {
	Field   string
	Code    ViolationCode
	Message string
	Params  map[string]any
}

type Error struct {
	Code       Code
	Message    string
	Err        error
	Violations []Violation
}

func New(code Code, message string, violations ...Violation) error {
	return &Error{Code: code, Message: message, Violations: violations}
}

func Wrap(err error, code Code, message string, violations ...Violation) error {
	return &Error{Code: code, Message: message, Err: err, Violations: violations}
}

func (e *Error) Error() string {
	s := string(e.Code)
	if e.Message != "" {
		s += ": " + e.Message
	}
	if e.Err != nil {
		s += ": " + e.Err.Error()
	}
	return s
}

func (e *Error) Unwrap() error { return e.Err }

func CodeOf(err error) Code {
	if err == nil {
		return ""
	}

	var e *Error
	if errors.As(err, &e) && e.Code != "" {
		return e.Code
	}

	return Internal
}

func MessageOf(err error) string {
	var e *Error
	if errors.As(err, &e) {
		return e.Message
	}

	return ""
}

func ViolationsOf(err error) []Violation {
	var e *Error
	if errors.As(err, &e) {
		return e.Violations
	}

	return nil
}
