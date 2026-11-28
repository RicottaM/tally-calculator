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

	api.route(http.MethodPost, "/api/v1/add", api.operation(binary(calculator.Add), "a", "b"))
	api.route(http.MethodPost, "/api/v1/subtract", api.operation(binary(calculator.Subtract), "a", "b"))
	api.route(http.MethodPost, "/api/v1/multiply", api.operation(binary(calculator.Multiply), "a", "b"))
	api.route(http.MethodPost, "/api/v1/divide", api.operation(binary(calculator.Divide), "a", "b"))
	api.route(http.MethodPost, "/api/v1/power", api.operation(binary(calculator.Power), "base", "exponent"))
	api.route(http.MethodPost, "/api/v1/sqrt", api.operation(unary(calculator.Sqrt), "value"))
	api.route(http.MethodPost, "/api/v1/percent", api.operation(unary(calculator.Percent), "value"))
	api.route(http.MethodGet, "/api/v1/health", health)
	api.mux.Handle("/", Adapt(logger, notFound))

	return Middleware(logger)(api.mux)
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
