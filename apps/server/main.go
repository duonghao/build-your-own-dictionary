package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"sync"
)

const host = ""
const port = 8080

type Word struct {
	ID   string `json:"id"`
	Word string `json:"word"`
}

type Store struct {
	mu    sync.Mutex
	words map[string]Word
}

func (s *Store) handleGetWord(w http.ResponseWriter, r *http.Request) {
	s.mu.Lock()
	defer s.mu.Unlock()

	searchedWord := r.PathValue("word")

	word, ok := s.words[searchedWord]

	if !ok {
		http.NotFound(w, r)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(word); err != nil {
		log.Printf("encode word %q: %v", word.Word, err)
	}
}

func main() {
	store := &Store{
		words: map[string]Word{
			"one": {ID: "test-1", Word: "one"},
		},
	}

	mux := http.NewServeMux()
	s := &http.Server{
		Addr:    fmt.Sprintf("%s:%v", host, port),
		Handler: mux,
	}

	mux.HandleFunc("GET /api/words/{word}", store.handleGetWord)

	log.Fatal(s.ListenAndServe())
}
