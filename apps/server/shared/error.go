package shared

import "errors"

type Error struct {
	Key     string `json:"key"`
	Message string `json:"message"`
}

var NotFoundError = errors.New("not-found")
