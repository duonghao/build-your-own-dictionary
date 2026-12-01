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

func (s *Store) handlePostWord(w http.ResponseWriter, r *http.Request) {
	s.mu.Lock()
	defer s.mu.Unlock()

	type WordSubmission struct {
		Word string `json:"word"`
	}
	var v WordSubmission
	if err := json.NewDecoder(r.Body).Decode(&v); err != nil {
		log.Printf("decode word: %v", err)
	}

	_, ok := s.words[v.Word]

	if ok {
		type Error struct {
			Key     string `json:"key"`
			Message string `json:"message"`
		}

		w.WriteHeader(409)
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(Error{"conflict", "word already exists"}); err != nil {
			log.Printf("encode error: %v", err)
		}
		return
	}

	word := Word{ID: v.Word, Word: v.Word}
	s.words[v.Word] = word
	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(word); err != nil {
		log.Printf("encode word %v: %v", word, err)
	}
}

func main() {
	store := &Store{
		words: map[string]Word{
			"one": {ID: "one", Word: "one"},
		},
	}

	mux := http.NewServeMux()
	s := &http.Server{
		Addr:    fmt.Sprintf("%s:%v", host, port),
		Handler: mux,
	}

	mux.HandleFunc("GET /api/words/{word}", store.handleGetWord)
	mux.HandleFunc("POST /api/words", store.handlePostWord)

	log.Fatal(s.ListenAndServe())
}
