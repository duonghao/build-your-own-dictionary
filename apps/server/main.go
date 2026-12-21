package main

import (
	"byod/server/api"
	"byod/server/db"
	"byod/server/env"
	"byod/server/word"
	"context"
	"fmt"
	"log"
	"log/slog"
	"net/http"
)

const host = ""
const port = 8080

func main() {
	config, err := env.LoadConfig()

	if err != nil {
		log.Fatal(err)
	}

	slog.SetDefault(api.NewLogger(config.LogLevel))

	db, err := db.New(context.Background(), config)

	if err != nil {
		log.Fatalf("db.New: %v", err)
	}

	mux := http.NewServeMux()
	s := &http.Server{
		Addr:    fmt.Sprintf("%s:%v", host, port),
		Handler: api.RequestMiddleware(api.RecoverMiddleware(mux)),
	}

	store := word.NewStore(db)
	service := word.NewService(store)
	handler := word.NewHandler(service)

	handler.Register(mux)

	log.Fatal(s.ListenAndServe())
}
