package main

import (
	"byod/server/word"
	"fmt"
	"log"
	"net/http"
)

const host = ""
const port = 8080

func main() {
	mux := http.NewServeMux()
	s := &http.Server{
		Addr:    fmt.Sprintf("%s:%v", host, port),
		Handler: mux,
	}

	store := word.NewStore()
	service := word.NewService(store)
	handler := word.NewHandler(service)

	handler.Register(mux)

	log.Fatal(s.ListenAndServe())
}
