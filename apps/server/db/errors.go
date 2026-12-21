package db

import (
	"errors"
	"strings"

	"github.com/jackc/pgerrcode"
	"github.com/jackc/pgx/v5/pgconn"
)

func UniqueViolation(err error) (column string, ok bool) {
	var pgErr *pgconn.PgError
	if !errors.As(err, &pgErr) || pgErr.Code != pgerrcode.UniqueViolation {
		return "", false
	}

	column, found := strings.CutPrefix(pgErr.ConstraintName, pgErr.TableName+"_")
	if !found {
		return "", true
	}

	column, found = strings.CutSuffix(column, "_key")
	if !found {
		return "", true
	}

	return column, true
}
