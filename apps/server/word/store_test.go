package word

import (
	"byod/server/apperr"
	"byod/server/db"
	"byod/server/env"
	"context"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	testPool    *pgxpool.Pool
	testPoolErr error
)

func TestMain(m *testing.M) {
	testPool, testPoolErr = openTestPool()

	m.Run()

	if testPool != nil {
		testPool.Close()
	}
}

func openTestPool() (*pgxpool.Pool, error) {
	config, err := env.LoadConfig("../.env.test")
	if err != nil {
		return nil, err
	}

	return db.New(context.Background(), config)
}

func newTestStore(t *testing.T) *Store {
	t.Helper()

	if testPoolErr != nil {
		t.Fatal(testPoolErr)
	}

	tx, err := testPool.Begin(t.Context())
	if err != nil {
		t.Fatalf("begin: %v", err)
	}

	t.Cleanup(func() {
		if err := tx.Rollback(context.Background()); err != nil {
			t.Errorf("rollback: %v", err)
		}
	})

	return NewStore(tx)
}

func mustCreate(t *testing.T, s *Store, word string) Word {
	t.Helper()

	w, err := s.create(t.Context(), word)
	if err != nil {
		t.Fatalf("create(%q): unexpected error: %v", word, err)
	}

	return w
}

func TestStore_CreateThenGet(t *testing.T) {
	s := newTestStore(t)

	created := mustCreate(t, s, "apple")

	if created.Word != "apple" {
		t.Errorf("create(%q).Word = %q, want %q", "apple", created.Word, "apple")
	}
	if created.ID.Version() != 7 {
		t.Errorf("create(%q).ID version = %d, want 7", "apple", created.ID.Version())
	}

	got, err := s.get(t.Context(), "apple")
	if err != nil {
		t.Fatalf("get(%q): unexpected error: %v", "apple", err)
	}
	if got != created {
		t.Errorf("get(%q) = %+v, want %+v", "apple", got, created)
	}
}

func TestStore_GetMissing(t *testing.T) {
	s := newTestStore(t)

	_, err := s.get(t.Context(), "missing")
	if apperr.CodeOf(err) != apperr.NotFound {
		t.Errorf("get(%q) error = %v, want code %v", "missing", err, apperr.NotFound)
	}
}

func TestStore_CreateDuplicate(t *testing.T) {
	s := newTestStore(t)

	mustCreate(t, s, "apple")

	_, err := s.create(t.Context(), "apple")
	if apperr.CodeOf(err) != apperr.Conflict {
		t.Errorf("create(%q) twice error = %v, want code %v", "apple", err, apperr.Conflict)
	}
	assertTaken(t, err, "word")
}

func TestStore_UpdateKeepsID(t *testing.T) {
	s := newTestStore(t)

	created := mustCreate(t, s, "apple")

	updated, err := s.update(t.Context(), created.ID, "pear")
	if err != nil {
		t.Fatalf("update(%s, %q): unexpected error: %v", created.ID, "pear", err)
	}

	want := Word{ID: created.ID, Word: "pear"}
	if updated != want {
		t.Errorf("update(%s, %q) = %+v, want %+v", created.ID, "pear", updated, want)
	}

	got, err := s.get(t.Context(), "pear")
	if err != nil {
		t.Fatalf("get(%q): unexpected error: %v", "pear", err)
	}
	if got != want {
		t.Errorf("get(%q) = %+v, want %+v", "pear", got, want)
	}

	_, err = s.get(t.Context(), "apple")
	if apperr.CodeOf(err) != apperr.NotFound {
		t.Errorf("get(%q) after rename error = %v, want code %v", "apple", err, apperr.NotFound)
	}
}

func TestStore_UpdateMissing(t *testing.T) {
	s := newTestStore(t)

	id := uuid.New()

	_, err := s.update(t.Context(), id, "pear")
	if apperr.CodeOf(err) != apperr.NotFound {
		t.Errorf("update(%s, %q) error = %v, want code %v", id, "pear", err, apperr.NotFound)
	}
}

func TestStore_UpdateConflict(t *testing.T) {
	s := newTestStore(t)

	apple := mustCreate(t, s, "apple")
	mustCreate(t, s, "pear")

	_, err := s.update(t.Context(), apple.ID, "pear")
	if apperr.CodeOf(err) != apperr.Conflict {
		t.Errorf("update(%s, %q) error = %v, want code %v", apple.ID, "pear", err, apperr.Conflict)
	}
	assertTaken(t, err, "word")
}

func TestStore_Delete(t *testing.T) {
	s := newTestStore(t)

	mustCreate(t, s, "apple")

	if err := s.delete(t.Context(), "apple"); err != nil {
		t.Fatalf("delete(%q): unexpected error: %v", "apple", err)
	}

	_, err := s.get(t.Context(), "apple")
	if apperr.CodeOf(err) != apperr.NotFound {
		t.Errorf("get(%q) after delete error = %v, want code %v", "apple", err, apperr.NotFound)
	}
}

func TestStore_DeleteMissing(t *testing.T) {
	s := newTestStore(t)

	err := s.delete(t.Context(), "missing")
	if apperr.CodeOf(err) != apperr.NotFound {
		t.Errorf("delete(%q) error = %v, want code %v", "missing", err, apperr.NotFound)
	}
}

func assertTaken(t *testing.T, err error, field string) {
	t.Helper()

	vs := apperr.ViolationsOf(err)
	if len(vs) != 1 || vs[0].Field != field || vs[0].Code != apperr.ViolationTaken {
		t.Errorf("violations = %+v, want one %q on %q", vs, apperr.ViolationTaken, field)
	}
}
