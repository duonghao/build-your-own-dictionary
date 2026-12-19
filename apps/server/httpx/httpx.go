package httpx

import (
	"encoding/json/v2"
	"errors"
	"fmt"
	"mime"
	"net/http"
	"strconv"
)

const (
	KB = 1 << 10
	MB = 1 << 20
	GB = 1 << 30
)

const DefaultMaxBodyBytes = 1 * MB
const JSONMediaType = "application/json"

func write(w http.ResponseWriter, statusCode int, b []byte) error {
	w.Header().Set("Content-Length", strconv.Itoa(len(b)))
	w.WriteHeader(statusCode)

	_, err := w.Write(b)
	if err != nil {
		return fmt.Errorf("httpx.write: %w: %v", ErrWrite, err)
	}

	return nil
}

func WriteJSON[T any](w http.ResponseWriter, statusCode int, body T) error {
	b, err := json.Marshal(body)
	if err != nil {
		return fmt.Errorf("httpx.WriteJSON: %w: %v", ErrMarshal, err)
	}

	w.Header().Set("Content-Type", JSONMediaType)

	return write(w, statusCode, b)
}

func ReadJSON[T any](w http.ResponseWriter, r *http.Request) (T, error) {
	const (
		msgUnsupportedMediaType = "Content-Type must be application/json"
		msgBodyTooLarge         = "request body exceeds the size limit"
		msgMalformedBody        = "request body must be valid JSON"
	)

	var v T

	// validate mime type
	contentType := r.Header.Get("Content-Type")
	mediaType, _, err := mime.ParseMediaType(contentType)

	if err != nil {
		if errors.Is(err, mime.ErrInvalidMediaParameter) {
			// params not required
		} else {
			return v, fmt.Errorf("httpx.ReadJSON: %w", newRequestError(http.StatusUnsupportedMediaType, msgUnsupportedMediaType, err))
		}
	}

	if mediaType != JSONMediaType {
		return v, fmt.Errorf("httpx.ReadJSON: media type %q: %w", mediaType, newRequestError(http.StatusUnsupportedMediaType, msgUnsupportedMediaType, nil))
	}

	// validate length
	if r.ContentLength > DefaultMaxBodyBytes {
		return v, fmt.Errorf(
			"httpx.ReadJSON: got %d, limit %d: %w",
			r.ContentLength,
			DefaultMaxBodyBytes,
			newRequestError(
				http.StatusRequestEntityTooLarge,
				msgBodyTooLarge,
				nil,
			),
		)
	}

	r.Body = http.MaxBytesReader(w, r.Body, DefaultMaxBodyBytes)

	err = json.UnmarshalRead(r.Body, &v)

	if err != nil {
		var e *http.MaxBytesError
		if errors.As(err, &e) {
			return v, fmt.Errorf("httpx.ReadJSON: %w", newRequestError(http.StatusRequestEntityTooLarge, msgBodyTooLarge, err))
		}

		return v, fmt.Errorf("httpx.ReadJSON: %w", newRequestError(http.StatusBadRequest, msgMalformedBody, err))
	}

	return v, nil
}
