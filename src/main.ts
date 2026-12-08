import "dotenv/config";
import { app } from "./app";
import { connect } from "./config/database";

const port: number = Number(process.env.PORT) || 3000;

async function start(): Promise<void> {
    await connect();
    app.listen(port, (): void => console.log(`Server running on port ${port}`));
}

start().catch((error: unknown): void => {
    console.error("Failed to start:", error);
    process.exit(1);
});
