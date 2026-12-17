package word

import (
	"byod/server/httpx"
	"errors"
	"log/slog"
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

func logResponseErr(r *http.Request, err error) {
	ctx := r.Context()
	switch {
	case errors.Is(err, httpx.ErrWrite):
		slog.WarnContext(ctx, "write response", "err", err, "path", r.URL.Path)
	case errors.Is(err, httpx.ErrMarshal):
		slog.ErrorContext(ctx, "marshal response", "err", err, "path", r.URL.Path)
	default:
		slog.ErrorContext(ctx, "response", "err", err, "path", r.URL.Path)
	}
}

func (h *Handler) Get(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	wordParam := r.PathValue("word")

	word, err := h.service.FindWordByWord(ctx, wordParam)

	if err != nil {
		if errors.Is(err, ErrNotFound) {
			err = httpx.WriteProblem(w, httpx.Problem{
				Type:   "about:blank",
				Status: http.StatusNotFound,
				Title:  "Not Found",
			})
			if err != nil {
				logResponseErr(r, err)
			}
			return
		}

		slog.ErrorContext(ctx, "GET word", "err", err, "path", r.URL.Path)
		err = httpx.WriteProblem(w, httpx.Problem{
			Type:   "about:blank",
			Status: http.StatusInternalServerError,
			Title:  "Internal Server Error",
		})
		if err != nil {
			logResponseErr(r, err)
		}
		return
	}

	err = httpx.WriteJSON(w, http.StatusOK, word)

	if err != nil {
		logResponseErr(r, err)
	}
}

type PostBody struct {
	Word string `json:"word"`
}

func (h *Handler) Post(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	body, err := httpx.ReadJSON[PostBody](r)
	if err != nil {
		err = httpx.WriteProblem(w, httpx.Problem{
			Type:   "about:blank",
			Status: http.StatusBadRequest,
			Title:  "Bad Request",
		})
		if err != nil {
			logResponseErr(r, err)
		}
		return
	}

	word, err := h.service.CreateWord(ctx, body.Word)

	if err != nil {
		if errors.Is(err, ErrConflict) {
			err = httpx.WriteProblem(w, httpx.Problem{
				Type:   "about:blank",
				Status: http.StatusConflict,
				Title:  "Conflict",
			})
			if err != nil {
				logResponseErr(r, err)
			}
			return
		}

		slog.ErrorContext(ctx, "POST word", "err", err, "path", r.URL.Path)
		err = httpx.WriteProblem(w, httpx.Problem{
			Type:   "about:blank",
			Status: http.StatusInternalServerError,
			Title:  "Internal Server Error",
		})
		if err != nil {
			logResponseErr(r, err)
		}
		return
	}

	err = httpx.WriteJSON(w, http.StatusCreated, word)

	if err != nil {
		logResponseErr(r, err)
	}
}

type PatchBody struct {
	Word string `json:"word"`
}

func (h *Handler) Patch(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	body, err := httpx.ReadJSON[PatchBody](r)
	if err != nil {
		err = httpx.WriteProblem(w, httpx.Problem{
			Type:   "about:blank",
			Status: http.StatusBadRequest,
			Title:  "Bad Request",
		})
		if err != nil {
			logResponseErr(r, err)
		}
		return
	}

	wordParam := r.PathValue("word")

	oldWord, err := h.service.FindWordByWord(ctx, wordParam)

	if err != nil {
		if errors.Is(err, ErrNotFound) {
			err = httpx.WriteProblem(w, httpx.Problem{
				Type:   "about:blank",
				Status: http.StatusNotFound,
				Title:  "Not Found",
			})
			if err != nil {
				logResponseErr(r, err)
			}
			return
		}

		slog.ErrorContext(ctx, "PATCH word", "err", err, "path", r.URL.Path)
		err = httpx.WriteProblem(w, httpx.Problem{
			Type:   "about:blank",
			Status: http.StatusInternalServerError,
			Title:  "Internal Server Error",
		})
		if err != nil {
			logResponseErr(r, err)
		}
		return
	}

	updatedWord, err := h.service.UpdateWord(ctx, oldWord.ID, body.Word)

	if err != nil {
		if errors.Is(err, ErrNotFound) {
			err = httpx.WriteProblem(w, httpx.Problem{
				Type:   "about:blank",
				Status: http.StatusNotFound,
				Title:  "Not Found",
			})
			if err != nil {
				logResponseErr(r, err)
			}
			return
		}

		if errors.Is(err, ErrConflict) {
			err = httpx.WriteProblem(w, httpx.Problem{
				Type:   "about:blank",
				Status: http.StatusConflict,
				Title:  "Conflict",
			})
			if err != nil {
				logResponseErr(r, err)
			}
			return
		}

		slog.ErrorContext(ctx, "PATCH word", "err", err, "path", r.URL.Path)
		err = httpx.WriteProblem(w, httpx.Problem{
			Type:   "about:blank",
			Status: http.StatusInternalServerError,
			Title:  "Internal Server Error",
		})
		if err != nil {
			logResponseErr(r, err)
		}
		return
	}

	err = httpx.WriteJSON(w, http.StatusOK, updatedWord)

	if err != nil {
		logResponseErr(r, err)
	}
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	wordParam := r.PathValue("word")

	err := h.service.DeleteWord(ctx, wordParam)

	if err != nil {
		if errors.Is(err, ErrNotFound) {
			err = httpx.WriteProblem(w, httpx.Problem{
				Type:   "about:blank",
				Status: http.StatusNotFound,
				Title:  "Not Found",
			})
			if err != nil {
				logResponseErr(r, err)
			}
			return
		}

		slog.ErrorContext(ctx, "DELETE word", "err", err, "path", r.URL.Path)
		err = httpx.WriteProblem(w, httpx.Problem{
			Type:   "about:blank",
			Status: http.StatusInternalServerError,
			Title:  "Internal Server Error",
		})
		if err != nil {
			logResponseErr(r, err)
		}
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
