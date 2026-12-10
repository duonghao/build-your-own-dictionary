package word

import (
	"byod/server/shared"
	"errors"
	"fmt"
	"sync"
	"testing"
	"uuid"
)

func TestStore_SetThenGet(t *testing.T) {
	key := "test"
	value := Word{ID: uuid.New(), Word: key}
	store := NewStore()

	_, err := store.set(key, value)
	if err != nil {
		t.Fatalf("set(%q, %+v): unexpected error: %v", key, value, err)
	}

	got, err := store.get(key)
	if err != nil {
		t.Fatalf("get(%q): unexpected error: %v", key, err)
	}

	want := value
	if got != want {
		t.Errorf("get(%q) = %+v, want %+v", key, got, want)
	}
}

func TestStore_Delete(t *testing.T) {
	key := "test"
	value := Word{ID: uuid.New(), Word: key}
	store := NewStore()

	_, err := store.set(key, value)
	if err != nil {
		t.Fatalf("set(%q, %+v): unexpected error: %v", key, value, err)
	}

	store.delete(key)

	_, err = store.get(key)
	if !errors.Is(err, shared.NotFoundError) {
		t.Errorf("get(%q) error = %v, want %v", key, err, shared.NotFoundError)
	}
}

func TestStore_GetMissing(t *testing.T) {
	key := "test"
	store := NewStore()

	_, err := store.get(key)
	if !errors.Is(err, shared.NotFoundError) {
		t.Errorf("get(%q) error = %v, want %v", key, err, shared.NotFoundError)
	}
}

func TestStore_DeleteMissing(t *testing.T) {
	NewStore().delete("missing")
}

func TestStore_SetOverwrites(t *testing.T) {
	key := "test"
	value1 := Word{ID: uuid.New(), Word: "test1"}
	value2 := Word{ID: uuid.New(), Word: "test2"}
	store := NewStore()

	_, err := store.set(key, value1)
	if err != nil {
		t.Fatalf("set(%q, %+v): unexpected error: %v", key, value1, err)
	}

	_, err = store.set(key, value2)
	if err != nil {
		t.Fatalf("set(%q, %+v): unexpected error: %v", key, value2, err)
	}

	got, err := store.get(key)
	if err != nil {
		t.Fatalf("get(%q): unexpected error: %v", key, err)
	}

	want := value2
	if got != want {
		t.Errorf("get(%q) = %+v, want %+v", key, got, want)
	}
}

func TestStore_ConcurrentSets(t *testing.T) {
	concurrent := 50

	key := "test"
	store := NewStore()

	errs := make(chan error, concurrent)
	var wg sync.WaitGroup
	for i := range concurrent {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, err := store.set(key, Word{ID: uuid.New(), Word: fmt.Sprint(i)})
			errs <- err
		}()
	}
	wg.Wait()
	close(errs)

	for err := range errs {
		if err != nil {
			t.Errorf("concurrent set(%q): unexpected error: %v", key, err)
		}
	}

	if _, err := store.get(key); err != nil {
		t.Errorf("get(%q) after concurrent sets: unexpected error: %v", key, err)
	}
}
