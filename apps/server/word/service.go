package word

import (
	"context"

	"github.com/google/uuid"
)

type Service struct {
	store *Store
}

func NewService(s *Store) *Service { return &Service{store: s} }

func (s *Service) FindWordByWord(ctx context.Context, word string) (Word, error) {
	return s.store.get(ctx, word)
}

func (s *Service) CreateWord(ctx context.Context, word string) (Word, error) {
	return s.store.create(ctx, word)
}

func (s *Service) UpdateWord(ctx context.Context, id uuid.UUID, word string) (Word, error) {
	return s.store.update(ctx, id, word)
}

func (s *Service) DeleteWord(ctx context.Context, word string) error {
	return s.store.delete(ctx, word)
}
