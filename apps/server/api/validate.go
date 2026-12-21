package api

import "byod/server/apperr"

type Validator interface {
	Validate() []apperr.Violation
}

func Validate(v Validator) error {
	violations := v.Validate()
	if len(violations) == 0 {
		return nil
	}

	return apperr.New(apperr.Invalid, "", violations...)
}
