package word

import (
	"byod/server/apperr"
	"strings"
	"testing"
)

func TestValidateWord(t *testing.T) {
	tests := []struct {
		name string
		word string
		want apperr.ViolationCode
	}{
		{name: "valid", word: "apple"},
		{name: "empty", word: "", want: apperr.ViolationRequired},
		{name: "whitespace", word: "  ", want: apperr.ViolationRequired},
		{name: "at limit", word: strings.Repeat("é", MaxWordLength)},
		{name: "over limit", word: strings.Repeat("a", MaxWordLength+1), want: apperr.ViolationTooLong},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			for _, v := range []interface{ Validate() []apperr.Violation }{PostBody{Word: tt.word}, PatchBody{Word: tt.word}} {
				got := v.Validate()

				if tt.want == "" {
					if len(got) != 0 {
						t.Errorf("%T{%q}.Validate() = %v, want none", v, tt.word, got)
					}
					continue
				}

				if len(got) != 1 || got[0].Code != tt.want || got[0].Field != "word" {
					t.Errorf("%T{%q}.Validate() = %v, want one %q on word", v, tt.word, got, tt.want)
				}
			}
		})
	}
}
