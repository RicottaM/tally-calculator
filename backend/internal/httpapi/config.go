package httpapi

import (
	"fmt"
	"strconv"
)

const (
	defaultPort         = 8080
	defaultMaxBodyBytes = 1024
	maxPort             = 65535
	maxBodyBytesCeiling = 1 << 20
)

type Config struct {
	Port         int
	MaxBodyBytes int64
}

func LoadConfig(getenv func(string) string) (Config, error) {
	port, err := intFromEnv(getenv, "PORT", defaultPort, 1, maxPort)
	if err != nil {
		return Config{}, err
	}
	maxBodyBytes, err := intFromEnv(getenv, "MAX_BODY_BYTES", defaultMaxBodyBytes, 1, maxBodyBytesCeiling)
	if err != nil {
		return Config{}, err
	}
	return Config{Port: port, MaxBodyBytes: int64(maxBodyBytes)}, nil
}

func intFromEnv(getenv func(string) string, name string, fallback, lowest, highest int) (int, error) {
	raw := getenv(name)
	if raw == "" {
		return fallback, nil
	}
	value, err := strconv.Atoi(raw)
	if err != nil || value < lowest || value > highest {
		return 0, fmt.Errorf("%s must be a whole number from %d to %d, got %q", name, lowest, highest, raw)
	}
	return value, nil
}
