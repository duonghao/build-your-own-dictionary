package api

import (
	"byod/server/apperr"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"testing"
)

func TestProblemFor(t *testing.T) {
	taken := apperr.Violation{Field: "word", Code: apperr.ViolationTaken, Message: "is already taken"}

	tests := []struct {
		name string
		err  error
		want string
	}{
		{
			name: "validation with violations",
			err: fmt.Errorf("handler: %w", apperr.New(apperr.Invalid, "",
				apperr.Violation{Field: "word", Code: apperr.ViolationRequired, Message: "is required"},
				apperr.Violation{Field: "note", Code: apperr.ViolationTooLong, Message: "must be at most 64 characters", Params: map[string]any{"max": 64}},
			)),
			want: `{"type":"/problems/validation-error","status":422,"title":"Unprocessable Entity","detail":"the request is invalid","errors":[{"pointer":"#/word","code":"required","detail":"is required"},{"pointer":"#/note","code":"too_long","detail":"must be at most 64 characters","params":{"max":64}}]}`,
		},
		{
			name: "conflict with taken",
			err:  apperr.Wrap(errors.New("unique"), apperr.Conflict, "word already exists", taken),
			want: `{"type":"/problems/conflict","status":409,"title":"Conflict","detail":"word already exists","errors":[{"pointer":"#/word","code":"taken","detail":"is already taken"}]}`,
		},
		{
			name: "conflict without violations",
			err:  apperr.New(apperr.Conflict, "word already exists"),
			want: `{"type":"/problems/conflict","status":409,"title":"Conflict","detail":"word already exists"}`,
		},
		{
			name: "internal hides violations",
			err:  apperr.New(apperr.Internal, "secret", taken),
			want: `{"type":"about:blank","status":500,"title":"Internal Server Error","detail":"an internal error occurred"}`,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			b, err := json.Marshal(problemFor(tt.err), json.Deterministic(true))
			if err != nil {
				t.Fatalf("marshal: %v", err)
			}

			got := jsontext.Value(b)
			want := jsontext.Value(tt.want)
			if err := got.Canonicalize(); err != nil {
				t.Fatalf("canonicalize got: %v", err)
			}
			if err := want.Canonicalize(); err != nil {
				t.Fatalf("canonicalize want: %v", err)
			}

			if string(got) != string(want) {
				t.Errorf("problemFor(%v)\n got  %s\n want %s", tt.err, got, want)
			}
		})
	}
}

func TestProblemFor_DoesNotMutateTable(t *testing.T) {
	problemFor(apperr.New(apperr.Conflict, "", apperr.Violation{Field: "word", Code: apperr.ViolationTaken}))

	if problems[apperr.Conflict].Extensions != nil {
		t.Errorf("problems[Conflict].Extensions = %v, want nil", problems[apperr.Conflict].Extensions)
	}
}
