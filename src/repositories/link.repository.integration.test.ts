import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { ILink } from "../types/ILink";

let mongo: MongoMemoryServer;
let linkRepository: typeof import("./link.repository");
let database: typeof import("../config/database");

const link = {
    url: "https://google.com",
    shortUrl: "abc12345",
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 60_000),
};

beforeAll(async (): Promise<void> => {
    mongo = await MongoMemoryServer.create();

    process.env.MongoConnectionURI = mongo.getUri();
    process.env.MongoDatabaseName = "test";
    process.env.MongoCollection = "url";

    database = await import("../config/database");
    linkRepository = await import("./link.repository");

    await database.connect();
}, 60_000);

afterAll(async (): Promise<void> => {
    await mongo.stop();
});

beforeEach(async (): Promise<void> => {
    await database.collection.deleteMany({});
});

describe("link.repository (integration)", (): void => {
    it("inserts a link", async (): Promise<void> => {
        await expect(linkRepository.insert({ ...link })).resolves.toBe(true);

        expect(await database.collection.countDocuments()).toBe(1);
    });

    it("returns false and keeps one link when the code already exists", async (): Promise<void> => {
        await linkRepository.insert({ ...link });

        const second: boolean = await linkRepository.insert({ ...link, url: "https://other.com" });

        expect(second).toBe(false);
        expect(await database.collection.countDocuments()).toBe(1);
    });

    it("finds a link by its short URL", async (): Promise<void> => {
        await linkRepository.insert({ ...link });

        const found: ILink | null = await linkRepository.findOne("abc12345");

        expect(found).toMatchObject({ url: "https://google.com", shortUrl: "abc12345" });
    });

    it("returns null when the link does not exist", async (): Promise<void> => {
        await expect(linkRepository.findOne("missing")).resolves.toBeNull();
    });

    it("removes a link", async (): Promise<void> => {
        await linkRepository.insert({ ...link });

        await linkRepository.remove("abc12345");

        expect(await linkRepository.findOne("abc12345")).toBeNull();
    });
});