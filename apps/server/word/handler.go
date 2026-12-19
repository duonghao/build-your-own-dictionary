package word

import (
	"byod/server/api"
	"byod/server/httpx"
	"net/http"
)

type Handler struct {
	service *Service
}

func NewHandler(s *Service) *Handler { return &Handler{service: s} }

func (h *Handler) Register(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/words/{word}", api.Handle(h.Get))
	mux.HandleFunc("POST /api/words", api.Handle(h.Post))
	mux.HandleFunc("PATCH /api/words/{word}", api.Handle(h.Patch))
	mux.HandleFunc("DELETE /api/words/{word}", api.Handle(h.Delete))
}

func (h *Handler) Get(w http.ResponseWriter, r *http.Request) error {
	ctx := r.Context()

	word, err := h.service.FindWordByWord(ctx, r.PathValue("word"))
	if err != nil {
		return err
	}

	return httpx.WriteJSON(w, http.StatusOK, word)
}

type PostBody struct {
	Word string `json:"word"`
}

func (h *Handler) Post(w http.ResponseWriter, r *http.Request) error {
	ctx := r.Context()

	body, err := httpx.ReadJSON[PostBody](w, r)
	if err != nil {
		return err
	}

	word, err := h.service.CreateWord(ctx, body.Word)
	if err != nil {
		return err
	}

	return httpx.WriteJSON(w, http.StatusCreated, word)
}

type PatchBody struct {
	Word string `json:"word"`
}

func (h *Handler) Patch(w http.ResponseWriter, r *http.Request) error {
	ctx := r.Context()

	body, err := httpx.ReadJSON[PatchBody](w, r)
	if err != nil {
		return err
	}

	oldWord, err := h.service.FindWordByWord(ctx, r.PathValue("word"))
	if err != nil {
		return err
	}

	updatedWord, err := h.service.UpdateWord(ctx, oldWord.ID, body.Word)
	if err != nil {
		return err
	}

	return httpx.WriteJSON(w, http.StatusOK, updatedWord)
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) error {
	ctx := r.Context()

	err := h.service.DeleteWord(ctx, r.PathValue("word"))
	if err != nil {
		return err
	}

	w.WriteHeader(http.StatusNoContent)
	return nil
}
