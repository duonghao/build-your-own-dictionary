package word

import (
	"context"
	"errors"
	"fmt"

	"github.com/google/uuid"
	"github.com/jackc/pgerrcode"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

var ErrConflict = errors.New("conflict")
var ErrNotFound = errors.New("not-found")
var ErrFailed = errors.New("failed")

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
			return Word{}, fmt.Errorf("get word %q: %w", word, ErrNotFound)
		}
		return Word{}, fmt.Errorf("get word %q: %w: %v", word, ErrFailed, err)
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
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) {
			switch pgErr.Code {
			case pgerrcode.UniqueViolation:
				return Word{}, fmt.Errorf("create word %q: %w: %v", word, ErrConflict, err)
			}
		}
		return Word{}, fmt.Errorf("create word %q: %w: %v", word, ErrFailed, err)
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
			return Word{}, fmt.Errorf("update word %s: %w", id, ErrNotFound)
		}
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) {
			switch pgErr.Code {
			case pgerrcode.UniqueViolation:
				return Word{}, fmt.Errorf("update word %s to %q: %w: %v", id, word, ErrConflict, err)
			}
		}
		return Word{}, fmt.Errorf("update word %s to %q: %w: %v", id, word, ErrFailed, err)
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
		return fmt.Errorf("delete word %q: %w: %v", word, ErrFailed, err)
	}

	_, err = pgx.CollectOneRow(rows, func(row pgx.CollectableRow) (Word, error) {
		var w Word
		err := row.Scan(&w.ID, &w.Word)
		return w, err
	})

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return fmt.Errorf("delete word %q: %w", word, ErrNotFound)
		}

		return fmt.Errorf("delete word %q: %w: %v", word, ErrFailed, err)
	}

	return nil
}
