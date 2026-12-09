package word

import "uuid"

type Service struct {
	store *Store
}

func NewService(s *Store) *Service { return &Service{store: s} }

func (s *Service) FindWordByWord(word string) (Word, error) {
	return s.store.get(word)
}

func (s *Service) CreateWord(word string) (Word, error) {
	return s.store.set(word, Word{ID: uuid.New(), Word: word})
}

func (s *Service) UpdateWord(word string, upd Word) (Word, error) {
	s.DeleteWord(word)
	return s.store.set(upd.Word, upd)
}

func (s *Service) DeleteWord(word string) {
	s.store.delete(word)
}
