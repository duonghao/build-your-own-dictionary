package db

import (
	"byod/server/env"
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

const pingTimeout = 5 * time.Second

func New(ctx context.Context, config *env.Config) (*pgxpool.Pool, error) {
	poolConfig, err := pgxpool.ParseConfig(fmt.Sprint(config.DB))
	if err != nil {
		return nil, fmt.Errorf("db.New: parse config: %v", err)
	}

	pool, err := pgxpool.NewWithConfig(context.Background(), poolConfig)
	if err != nil {
		return nil, fmt.Errorf("db.New: create pool: %v", err)
	}

	ctx, cancel := context.WithTimeout(ctx, pingTimeout)
	defer cancel()

	err = pool.Ping(ctx)
	if err != nil {
		if errors.Is(err, context.DeadlineExceeded) {
			// TODO: retry
		}
		pool.Close()
		return nil, fmt.Errorf("db.New: ping database: %v", err)
	}

	return pool, nil
}
