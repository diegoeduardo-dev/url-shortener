import "dotenv/config";
import { app } from "./app";
import { connect } from "./config/database";

const port = Number(process.env.PORT) || 3000;

async function start() {
    await connect();
    app.listen(port, () => console.log(`Server running on port ${port}`));
}

start().catch((error) => {
    console.error("Failed to start:", error);
    process.exit(1);
});
