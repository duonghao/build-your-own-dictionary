package word

import (
	"byod/server/shared"
	"fmt"
	"sync"
	"uuid"
)

type Store struct {
	mu    sync.Mutex
	words map[string]Word
}

type Word struct {
	ID   uuid.UUID `json:"id"`
	Word string    `json:"word"`
}

func NewStore() *Store { return &Store{words: make(map[string]Word)} }

func (s *Store) get(key string) (Word, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	fmt.Println(s)

	word, exists := s.words[key]

	if !exists {
		return Word{}, shared.NotFoundError
	}

	return word, nil
}

func (s *Store) set(key string, Word Word) (Word, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.words[key] = Word

	return Word, nil
}

func (s *Store) delete(key string) {
	s.mu.Lock()
	defer s.mu.Unlock()

	delete(s.words, key)
}
