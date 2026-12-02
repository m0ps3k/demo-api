package main

import (
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"os"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

type task struct {
	ID     int    `json:"id"`
	Title  string `json:"title"`
	Status string `json:"status"`
}

var digits = regexp.MustCompile(`^[0-9]+$`)

const badBody = "Expected title (1–120 characters) and optional status (open or done)"

func reply(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(payload)
}

func problem(w http.ResponseWriter, status int, code, message string) {
	reply(w, status, map[string]string{"code": code, "message": message})
}

func main() {
	data, err := os.ReadFile("../fixtures.json")
	if err != nil {
		log.Fatal(err)
	}
	var tasks []task
	if err := json.Unmarshal(data, &tasks); err != nil {
		log.Fatal(err)
	}
	var lock sync.Mutex
	origin := os.Getenv("DEMO_ALLOWED_ORIGIN")
	if origin == "" {
		origin = "http://localhost:8080"
	}
	host := os.Getenv("DEMO_HOST")
	if host == "" {
		host = "127.0.0.1"
	}
	router := http.NewServeMux()
	router.HandleFunc("GET /tasks", func(w http.ResponseWriter, r *http.Request) {
		status := r.URL.Query()["status"]
		if len(status) > 0 && status[0] != "open" && status[0] != "done" {
			problem(w, 400, "validation", "Invalid status")
			return
		}
		lock.Lock()
		defer lock.Unlock()
		filtered := make([]task, 0)
		for _, item := range tasks {
			if len(status) == 0 || item.Status == status[0] {
				filtered = append(filtered, item)
			}
		}
		reply(w, 200, filtered)
	})
	router.HandleFunc("GET /tasks/{id}", func(w http.ResponseWriter, r *http.Request) {
		raw := r.PathValue("id")
		id, err := strconv.ParseInt(raw, 10, 32)
		if err != nil || id < 1 || !digits.MatchString(raw) {
			problem(w, 400, "validation", "Invalid id")
			return
		}
		lock.Lock()
		defer lock.Unlock()
		for _, item := range tasks {
			if item.ID == int(id) {
				reply(w, 200, item)
				return
			}
		}
		problem(w, 404, "not_found", "Task not found")
	})
	router.HandleFunc("POST /tasks", func(w http.ResponseWriter, r *http.Request) {
		var payload map[string]any
		decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 100*1024))
		if decoder.Decode(&payload) != nil || !errors.Is(decoder.Decode(new(any)), io.EOF) {
			problem(w, 400, "validation", badBody)
			return
		}
		title, _ := payload["title"].(string)
		title = strings.TrimSpace(title)
		status := "open"
		if raw, exists := payload["status"]; exists {
			status, _ = raw.(string)
		}
		if title == "" || utf8.RuneCountInString(title) > 120 || (status != "open" && status != "done") {
			problem(w, 400, "validation", badBody)
			return
		}
		lock.Lock()
		defer lock.Unlock()
		item := task{ID: tasks[len(tasks)-1].ID + 1, Title: title, Status: status}
		tasks = append(tasks, item)
		w.Header().Set("Location", "/tasks/"+strconv.Itoa(item.ID))
		reply(w, 201, item)
	})
	server := http.Server{Addr: host + ":5088", ReadHeaderTimeout: 5 * time.Second, Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Add("Vary", "Origin")
		if r.Header.Get("Origin") == origin {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Expose-Headers", "Location")
			if r.Method == "OPTIONS" {
				w.Header().Set("Access-Control-Allow-Methods", "GET, POST")
				w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			}
		}
		if r.Method == "OPTIONS" {
			w.WriteHeader(204)
			return
		}
		if strings.HasPrefix(r.URL.Path, "/tasks") && r.Header.Get("Authorization") != "Bearer tasks-demo-token" {
			problem(w, 401, "unauthorized", "Bearer token is required")
			return
		}
		router.ServeHTTP(w, r)
	})}
	log.Fatal(server.ListenAndServe())
}
