package main

import (
	"byod/server/db"
	"byod/server/env"
	"byod/server/word"
	"context"
	"fmt"
	"log"
	"log/slog"
	"net/http"
	"os"
)

const host = ""
const port = 8080

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))

	config, err := env.LoadConfig()

	if err != nil {
		log.Fatal(err)
	}

	db, err := db.New(context.Background(), config)

	if err != nil {
		log.Fatalf("db.New: %v", err)
	}

	mux := http.NewServeMux()
	s := &http.Server{
		Addr:    fmt.Sprintf("%s:%v", host, port),
		Handler: mux,
	}

	store := word.NewStore(db)
	service := word.NewService(store)
	handler := word.NewHandler(service)

	handler.Register(mux)

	log.Fatal(s.ListenAndServe())
}
