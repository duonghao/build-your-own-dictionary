package env

import (
	"errors"
	"fmt"
	"io/fs"
	"log/slog"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	DB       PostgresConfig
	LogLevel slog.Level
}

type PostgresConfig struct {
	Port     string
	Url      string
	Username string
	Password string
	Name     string
}

func (c PostgresConfig) String() string {
	return fmt.Sprintf("postgres://%s:%s@%s:%s/%s", c.Username, c.Password, c.Url, c.Port, c.Name)
}

func LoadConfig(files ...string) (*Config, error) {
	err := godotenv.Load(files...)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, fmt.Errorf("env.LoadConfig: %w", err)
	}

	var logLevel slog.Level
	if v := os.Getenv("LOG_LEVEL"); v != "" {
		if err := logLevel.UnmarshalText([]byte(v)); err != nil {
			return nil, fmt.Errorf("env.LoadConfig: LOG_LEVEL: %w", err)
		}
	}

	config := &Config{
		LogLevel: logLevel,
		DB: PostgresConfig{
			Port:     os.Getenv("DB_PORT"),
			Url:      os.Getenv("DB_URL"),
			Username: os.Getenv("DB_USERNAME"),
			Password: os.Getenv("DB_PASSWORD"),
			Name:     os.Getenv("DB_NAME")},
	}

	return config, nil
}
