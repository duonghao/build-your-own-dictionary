package word

import (
	"byod/server/apperr"
	"byod/server/db"
	"context"
	"errors"
	"fmt"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

type DBTX interface {
	Exec(ctx context.Context, sql string, args ...any) (pgconn.CommandTag, error)
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

type Store struct {
	db DBTX
}

type Word struct {
	ID   uuid.UUID `json:"id"`
	Word string    `json:"word"`
}

func NewStore(db DBTX) *Store { return &Store{db: db} }

func (s *Store) get(ctx context.Context, word string) (Word, error) {
	var w Word
	query := `
		SELECT id, word
		FROM words 
		WHERE word = $1;
	`
	err := s.db.QueryRow(ctx, query, word).Scan(&w.ID, &w.Word)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Word{}, fmt.Errorf("Store.get %q: %w", word, notFoundErr(err))
		}
		return Word{}, fmt.Errorf("Store.get %q: %w", word, err)
	}

	return w, nil
}

func (s *Store) create(ctx context.Context, word string) (Word, error) {
	var w Word
	query := `
		INSERT INTO words (word) 
		VALUES ($1)
		RETURNING id, word;
	`
	err := s.db.QueryRow(ctx, query, word).Scan(&w.ID, &w.Word)

	if err != nil {
		if column, ok := db.UniqueViolation(err); ok {
			return Word{}, fmt.Errorf("Store.create %q: %w", word, conflictErr(err, column))
		}
		return Word{}, fmt.Errorf("Store.create %q: %w", word, err)
	}

	return w, nil
}

func (s *Store) update(ctx context.Context, id uuid.UUID, word string) (Word, error) {
	var w Word
	query := `
		UPDATE words
		SET word=$1
		WHERE id = $2
		RETURNING id, word;
	`
	err := s.db.QueryRow(ctx, query, word, id).Scan(&w.ID, &w.Word)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Word{}, fmt.Errorf("Store.update %s to %q: %w", id, word, notFoundErr(err))
		}
		if column, ok := db.UniqueViolation(err); ok {
			return Word{}, fmt.Errorf("Store.update %s to %q: %w", id, word, conflictErr(err, column))
		}
		return Word{}, fmt.Errorf("Store.update %s to %q: %w", id, word, err)
	}

	return w, nil
}

func (s *Store) delete(ctx context.Context, word string) error {
	query := `
		DELETE FROM words
		WHERE word=$1
		RETURNING id, word
	`
	rows, err := s.db.Query(ctx, query, word)

	if err != nil {
		return fmt.Errorf("Store.delete %q: %w", word, err)
	}

	_, err = pgx.CollectOneRow(rows, func(row pgx.CollectableRow) (Word, error) {
		var w Word
		err := row.Scan(&w.ID, &w.Word)
		return w, err
	})

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return fmt.Errorf("Store.delete %q: %w", word, notFoundErr(err))
		}

		return fmt.Errorf("Store.delete %q: %w", word, err)
	}

	return nil
}

func notFoundErr(err error) error {
	return apperr.Wrap(err, apperr.NotFound, "word not found")
}

func conflictErr(err error, column string) error {
	if column == "" {
		return apperr.Wrap(err, apperr.Conflict, "word already exists")
	}

	return apperr.Wrap(err, apperr.Conflict, "word already exists", apperr.Violation{
		Field:   column,
		Code:    apperr.ViolationTaken,
		Message: "is already taken",
	})
}
