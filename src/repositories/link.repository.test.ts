import { describe, it, expect, vi, beforeEach } from "vitest";
import { MongoServerError } from "mongodb";
import { collection } from "../config/database";
import * as linkRepository from "./link.repository";

vi.mock("../config/database", () => ({
    collection: {
        insertOne: vi.fn(),
        findOne: vi.fn(),
        deleteOne: vi.fn(),
    },
}));

const link = {
    url: "https://google.com",
    shortUrl: "abc12345",
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 60_000),
};

describe("link.repository", (): void => {
    beforeEach((): void => {
        vi.resetAllMocks();
    });

    describe("insert", (): void => {
        it("returns true when the link is inserted", async (): Promise<void> => {
            vi.mocked(collection.insertOne).mockResolvedValue({} as any);

            await expect(linkRepository.insert(link)).resolves.toBe(true);
            expect(collection.insertOne).toHaveBeenCalledWith(link);
        });

        it("returns false when the code already exists", async (): Promise<void> => {
            const duplicateError = new MongoServerError({ message: "duplicate key", code: 11000 });
            vi.mocked(collection.insertOne).mockRejectedValue(duplicateError);

            await expect(linkRepository.insert(link)).resolves.toBe(false);
        });

        it("rethrows any other error", async (): Promise<void> => {
            const otherError = new MongoServerError({ message: "network down", code: 1 });
            vi.mocked(collection.insertOne).mockRejectedValue(otherError);

            await expect(linkRepository.insert(link)).rejects.toThrow("network down");
        });

        it("rethrows errors that are not Mongo errors", async (): Promise<void> => {
            vi.mocked(collection.insertOne).mockRejectedValue(new Error("boom"));

            await expect(linkRepository.insert(link)).rejects.toThrow("boom");
        });
    });

    describe("findOne", (): void => {
        it("finds a link by its short URL", async (): Promise<void> => {
            vi.mocked(collection.findOne).mockResolvedValue(link as any);

            await expect(linkRepository.findOne("abc12345")).resolves.toEqual(link);
            expect(collection.findOne).toHaveBeenCalledWith({ shortUrl: "abc12345" });
        });

        it("returns null when nothing is found", async (): Promise<void> => {
            vi.mocked(collection.findOne).mockResolvedValue(null);

            await expect(linkRepository.findOne("missing")).resolves.toBeNull();
        });
    });

    describe("remove", (): void => {
        it("deletes a link by its short URL", async (): Promise<void> => {
            vi.mocked(collection.deleteOne).mockResolvedValue({ acknowledged: true, deletedCount: 1 });

            await linkRepository.remove("abc12345");

            expect(collection.deleteOne).toHaveBeenCalledWith({ shortUrl: "abc12345" });
        });
    });
});