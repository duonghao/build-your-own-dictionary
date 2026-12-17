CREATE TABLE IF NOT EXISTS words (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    word text NOT NULL UNIQUE
);
