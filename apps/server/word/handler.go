package word

import (
	"byod/server/shared"
	"encoding/json"
	"log"
	"net/http"
)

type Handler struct {
	service *Service
}

func NewHandler(s *Service) *Handler { return &Handler{service: s} }

func (h *Handler) Register(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/words/{word}", h.Get)
	mux.HandleFunc("POST /api/words", h.Post)
	mux.HandleFunc("PATCH /api/words/{word}", h.Patch)
	mux.HandleFunc("DELETE /api/words/{word}", h.Delete)
}

func (h *Handler) Get(w http.ResponseWriter, r *http.Request) {
	wordParam := r.PathValue("word")

	word, exists := h.service.FindWordByWord(wordParam)

	if exists != nil {
		http.NotFound(w, r)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	if err := json.NewEncoder(w).Encode(word); err != nil {
		log.Printf("encode %q: %v", word.Word, err)
	}
}

type PostBody struct {
	Word string `json:"word"`
}

func (h *Handler) Post(w http.ResponseWriter, r *http.Request) {
	var body PostBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		log.Printf("decode: %v", err)
	}

	_, findWordErr := h.service.FindWordByWord(body.Word)

	if findWordErr == nil {
		w.WriteHeader(http.StatusConflict)
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(shared.Error{Key: "conflict", Message: "word already exists"}); err != nil {
			log.Printf("encode error: %v", err)
		}
		return
	}

	word, createWordErr := h.service.CreateWord(body.Word)

	if createWordErr != nil {
		w.WriteHeader(http.StatusInternalServerError)
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(shared.Error{Key: "internal", Message: "unable to create word"}); err != nil {
			log.Printf("encode error: %v", err)
		}
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusNoContent)
	if err := json.NewEncoder(w).Encode(word); err != nil {
		log.Printf("encode error: %v", err)
	}
}

type PatchBody struct {
	Word string `json:"word"`
}

func (h *Handler) Patch(w http.ResponseWriter, r *http.Request) {
	var body PatchBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		log.Printf("decode word: %v", err)
	}

	wordParam := r.PathValue("word")
	oldWord, findOldWordErr := h.service.FindWordByWord(wordParam)

	if findOldWordErr != nil {
		http.NotFound(w, r)
		return
	}

	newWord := Word{ID: oldWord.ID, Word: body.Word}

	if newWord.Word == oldWord.Word {
		w.WriteHeader(http.StatusNoContent)
		return
	}

	_, findNewWordErr := h.service.FindWordByWord(newWord.Word)

	if findNewWordErr == nil {
		w.WriteHeader(http.StatusConflict)
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(shared.Error{Key: "conflict", Message: "word already exists"}); err != nil {
			log.Printf("encode error: %v", err)
		}
		return
	}

	updatedWord, updatedWordErr := h.service.UpdateWord(oldWord.Word, newWord)

	if updatedWordErr != nil {
		w.WriteHeader(http.StatusInternalServerError)
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(shared.Error{Key: "internal", Message: "unable to patch word"}); err != nil {
			log.Printf("encode error: %v", err)
		}
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	if err := json.NewEncoder(w).Encode(updatedWord); err != nil {
		log.Printf("encode error: %v", err)
	}
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	wordParam := r.PathValue("word")

	_, findWordErr := h.service.FindWordByWord(wordParam)

	if findWordErr != nil {
		http.NotFound(w, r)
		return
	}

	h.service.DeleteWord(wordParam)

	w.WriteHeader(http.StatusNoContent)
}
