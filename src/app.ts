import express, {Request, Response, NextFunction, Express} from "express";
import { router } from "./routes/link.routes";
import {InvalidUrlError, LinkExpiredError, LinkNotFoundError} from "./errors/link.errors";

export const app: Express = express();
app.use(express.json());
app.use(router);
app.set("trust proxy", true);

app.use((error: Error, req: Request, res: Response, next: NextFunction): void => {
    if (error instanceof LinkNotFoundError) {
        res.status(404).send(error.message);
        return;
    }
    if (error instanceof LinkExpiredError) {
        res.status(410).send(error.message);
        return;
    }
    if (error instanceof InvalidUrlError) {
        res.status(400).send(error.message);
        return;
    }
    if(error instanceof  SyntaxError && "body" in error) {
        res.status(400).send("Invalid JSON body.");
        return;
    }

    console.error(error);
    res.status(500).send("Internal server error");
});