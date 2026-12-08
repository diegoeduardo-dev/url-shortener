import { describe, it, expect, vi, beforeEach } from "vitest";
import request, { type Response } from "supertest";
import * as linkService from "../services/link.service";
import { InvalidUrlError, LinkExpiredError, LinkNotFoundError } from "../errors/link.errors";
import { app } from "../app";

vi.mock("../services/link.service");

describe("link routes", (): void => {
    beforeEach((): void => {
        vi.resetAllMocks();
    });

    describe("POST /shortenUrl", (): void => {
        it("returns 400 when the body is missing", async (): Promise<void> => {
            const res: Response = await request(app).post("/shortenUrl");

            expect(res.status).toBe(400);
            expect(linkService.create).not.toHaveBeenCalled();
        });

        it("returns 400 when the JSON is malformed", async (): Promise<void> => {
            const res: Response = await request(app)
                .post("/shortenUrl")
                .set("Content-Type", "application/json")
                .send("{broken");

            expect(res.status).toBe(400);
            expect(res.text).toBe("Invalid JSON body.");
            expect(linkService.create).not.toHaveBeenCalled();
        });

        it("returns 201 with the short URL", async (): Promise<void> => {
            vi.mocked(linkService.create).mockResolvedValue("abc12345");

            const res: Response = await request(app)
                .post("/shortenUrl")
                .send({ url: "https://google.com" });

            expect(res.status).toBe(201);
            expect(res.body.shortUrl).toBe("abc12345");
            expect(res.body.link).toMatch(/\/abc12345$/);
            expect(linkService.create).toHaveBeenCalledWith("https://google.com");
        });

        it("returns 400 when url is missing", async (): Promise<void> => {
            const res: Response  = await request(app).post("/shortenUrl").send({});

            expect(res.status).toBe(400);
            expect(linkService.create).not.toHaveBeenCalled();
        });

        it("builds the link from the Host header", async (): Promise<void> => {
            vi.mocked(linkService.create).mockResolvedValue("abc12345");

            const res: Response = await request(app)
                .post("/shortenUrl")
                .set("Host", "short.test")
                .send({ url: "https://google.com" });

            expect(res.body.link).toBe("http://short.test/abc12345");
        });

        it("uses https when behind a proxy", async (): Promise<void> => {
            vi.mocked(linkService.create).mockResolvedValue("abc12345");

            const res: Response = await request(app)
                .post("/shortenUrl")
                .set("Host", "short.test")
                .set("X-Forwarded-Proto", "https")
                .send({ url: "https://google.com" });

            expect(res.body.link).toBe("https://short.test/abc12345");
        });

        it("returns 400 when url is not a string", async (): Promise<void> => {
            const res: Response = await request(app).post("/shortenUrl").send({ url: 123 });

            expect(res.status).toBe(400);
        });

        it("returns 400 when the service rejects the URL", async (): Promise<void> => {
            vi.mocked(linkService.create).mockRejectedValue(new InvalidUrlError("Invalid URL."));

            const res: Response = await request(app).post("/shortenUrl").send({ url: "nope" });

            expect(res.status).toBe(400);
            expect(res.text).toBe("Invalid URL.");
        });

        it("returns 500 on an unexpected error", async (): Promise<void> => {
            vi.spyOn(console, "error").mockImplementation((): void => {});
            vi.mocked(linkService.create).mockRejectedValue(new Error("boom"));

            const res: Response = await request(app)
                .post("/shortenUrl")
                .send({ url: "https://google.com" });

            expect(res.status).toBe(500);
            expect(res.text).toBe("Internal server error");
        });
    });

    describe("GET /:shortUrl", (): void => {
        it("redirects to the original URL", async (): Promise<void> => {
            vi.mocked(linkService.resolve).mockResolvedValue("https://google.com");

            const res: Response = await request(app).get("/abc12345");

            expect(res.status).toBe(302);
            expect(res.headers.location).toBe("https://google.com");
        });

        it("returns 404 when the link does not exist", async (): Promise<void> => {
            vi.mocked(linkService.resolve).mockRejectedValue(new LinkNotFoundError("URL not found."));

            const res: Response = await request(app).get("/missing");

            expect(res.status).toBe(404);
        });

        it("returns 500 when resolve fails unexpectedly", async (): Promise<void> => {
            vi.spyOn(console, "error").mockImplementation((): void => {});
            vi.mocked(linkService.resolve).mockRejectedValue(new Error("boom"));

            const res: Response = await request(app).get("/abc12345");

            expect(res.status).toBe(500);
            expect(res.text).toBe("Internal server error");
        });

        it("returns 410 when the link has expired", async (): Promise<void> => {
            vi.mocked(linkService.resolve).mockRejectedValue(new LinkExpiredError("This URL has expired."));

            const res: Response = await request(app).get("/old");

            expect(res.status).toBe(410);
        });
    });
});
