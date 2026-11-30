export type StorageType = Extract<keyof Window, "localStorage" | "sessionStorage">;
