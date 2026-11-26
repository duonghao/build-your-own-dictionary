package main

import (
	"fmt"
	"log"
	"net/http"
)

const host = ""
const port = 8080

func main() {
	s := &http.Server{
		Addr: fmt.Sprintf("%s:%v", host, port),
	}

	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprintf(w, "Hello, world!")
	})

	log.Fatal(s.ListenAndServe())
}
