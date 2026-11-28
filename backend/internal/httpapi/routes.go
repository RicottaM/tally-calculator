package httpapi

import (
	"log/slog"
	"net/http"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

type api struct {
	cfg    Config
	logger *slog.Logger
	mux    *http.ServeMux
}

func NewHandler(cfg Config, logger *slog.Logger) http.Handler {
	api := &api{cfg: cfg, logger: logger, mux: http.NewServeMux()}

	api.route(http.MethodPost, "/api/v1/add", api.binary(calculator.Add))
	api.route(http.MethodPost, "/api/v1/subtract", api.binary(calculator.Subtract))
	api.route(http.MethodPost, "/api/v1/multiply", api.binary(calculator.Multiply))
	api.route(http.MethodPost, "/api/v1/divide", api.binary(calculator.Divide))
	api.route(http.MethodPost, "/api/v1/power", api.power(calculator.Power))
	api.route(http.MethodPost, "/api/v1/sqrt", api.unary(calculator.Sqrt))
	api.route(http.MethodPost, "/api/v1/percent", api.unary(calculator.Percent))
	api.route(http.MethodGet, "/api/v1/health", health)
	api.mux.Handle("/", Adapt(logger, notFound))

	return Middleware(cfg, logger)(api.mux)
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
