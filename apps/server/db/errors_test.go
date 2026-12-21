package db

import (
	"errors"
	"fmt"
	"testing"

	"github.com/jackc/pgerrcode"
	"github.com/jackc/pgx/v5/pgconn"
)

func TestUniqueViolation(t *testing.T) {
	tests := []struct {
		name       string
		err        error
		wantColumn string
		wantOK     bool
	}{
		{
			name:       "default constraint name",
			err:        fmt.Errorf("wrap: %w", &pgconn.PgError{Code: pgerrcode.UniqueViolation, TableName: "words", ConstraintName: "words_word_key"}),
			wantColumn: "word",
			wantOK:     true,
		},
		{
			name:       "column with underscores",
			err:        &pgconn.PgError{Code: pgerrcode.UniqueViolation, TableName: "users", ConstraintName: "users_display_name_key"},
			wantColumn: "display_name",
			wantOK:     true,
		},
		{
			name:   "custom constraint name",
			err:    &pgconn.PgError{Code: pgerrcode.UniqueViolation, TableName: "words", ConstraintName: "uq_word"},
			wantOK: true,
		},
		{
			name: "other pg error",
			err:  &pgconn.PgError{Code: pgerrcode.NotNullViolation, TableName: "words", ConstraintName: "words_word_key"},
		},
		{
			name: "non pg error",
			err:  errors.New("boom"),
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			column, ok := UniqueViolation(tt.err)
			if column != tt.wantColumn || ok != tt.wantOK {
				t.Errorf("UniqueViolation(%v) = (%q, %v), want (%q, %v)", tt.err, column, ok, tt.wantColumn, tt.wantOK)
			}
		})
	}
}
