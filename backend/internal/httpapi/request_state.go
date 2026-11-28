package httpapi

import (
	"context"
	"crypto/rand"
	"net/http"
)

const requestIDHeader = "X-Request-ID"

type requestStateKey struct{}

type requestState struct {
	id   string
	code string
}

func identify(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		state := &requestState{id: rand.Text()}
		w.Header().Set(requestIDHeader, state.id)
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), requestStateKey{}, state)))
	})
}

func stateOf(ctx context.Context) *requestState {
	if state, ok := ctx.Value(requestStateKey{}).(*requestState); ok {
		return state
	}
	return &requestState{}
}
