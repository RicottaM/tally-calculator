package httpapi

import (
	"io/fs"
	"log/slog"
	"net/http"
	"path"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

type api struct {
	cfg    Config
	logger *slog.Logger
	mux    *http.ServeMux
}

func NewHandler(cfg Config, logger *slog.Logger, frontend fs.FS) http.Handler {
	api := &api{cfg: cfg, logger: logger, mux: http.NewServeMux()}

	api.route(http.MethodPost, "/api/v1/add", api.binary(calculator.Add, "a", "b"))
	api.route(http.MethodPost, "/api/v1/subtract", api.binary(calculator.Subtract, "a", "b"))
	api.route(http.MethodPost, "/api/v1/multiply", api.binary(calculator.Multiply, "a", "b"))
	api.route(http.MethodPost, "/api/v1/divide", api.binary(calculator.Divide, "a", "b"))
	api.route(http.MethodPost, "/api/v1/power", api.binary(calculator.Power, "base", "exponent"))
	api.route(http.MethodPost, "/api/v1/sqrt", api.unary(calculator.Sqrt, "value"))
	api.route(http.MethodPost, "/api/v1/percent", api.unary(calculator.Percent, "value"))
	api.route(http.MethodGet, "/api/v1/health", health)
	api.mux.Handle("/api", Adapt(logger, notFound))
	api.mux.Handle("/api/", Adapt(logger, notFound))
	api.mux.Handle("/", Adapt(logger, static(frontend)))

	return Middleware(logger)(api.cleanPathsOnly(api.mux))
}

func (api *api) route(method, path string, handler HandlerFunc) {
	api.mux.Handle(path, Adapt(api.logger, func(w http.ResponseWriter, r *http.Request) error {
		if r.Method != method {
			w.Header().Set("Allow", method)
			return errMethodNotAllowed
		}
		return handler(w, r)
	}))
}

func health(w http.ResponseWriter, _ *http.Request) error {
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	return nil
}

func notFound(http.ResponseWriter, *http.Request) error {
	return errNotFound
}

func (api *api) cleanPathsOnly(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if path.Clean(r.URL.Path) != r.URL.Path {
			Adapt(api.logger, notFound).ServeHTTP(w, r)
			return
		}
		next.ServeHTTP(w, r)
	})
}
