import { describe, it, expect, vi, beforeEach } from "vitest";
import * as linkRepository from "../repositories/link.repository";
import * as linkService from "./link.service";
import {InvalidUrlError, LinkCodeGenerationError, LinkExpiredError, LinkNotFoundError} from "../errors/link.errors";
import type { ILink } from "../types/ILink";

const SEVEN_DAYS_MS: number = 7 * 24 * 60 * 60 * 1000;

vi.mock("../repositories/link.repository");

describe("link.service", (): void => {
    beforeEach((): void => {
        vi.resetAllMocks();
    });

    describe("create", (): void => {
        it("rejects an invalid URL", async (): Promise<void> => {
            await expect(linkService.create("not a url")).rejects.toThrow(InvalidUrlError);
        });

        it("rejects non-HTTP protocols", async (): Promise<void> => {
            await expect(linkService.create("ftp://site.com")).rejects.toThrow(InvalidUrlError);
        });

        it.each(["javascript:alert(1)", "data:text/html,hi"])("rejects %s", async (url: string): Promise<void> => {
            await expect(linkService.create(url)).rejects.toThrow(InvalidUrlError);
        });

        it("stores the normalized URL", async (): Promise<void> => {
            vi.mocked(linkRepository.insert).mockResolvedValue(true);

            await linkService.create("https://google.com");

            const savedLink: ILink = vi.mocked(linkRepository.insert).mock.calls[0][0];
            expect(savedLink.url).toBe("https://google.com/");
        });

        it("sets the expiration to 7 days by default", async (): Promise<void> => {
            vi.mocked(linkRepository.insert).mockResolvedValue(true);

            await linkService.create("https://google.com");

            const savedLink: ILink = vi.mocked(linkRepository.insert).mock.calls[0][0];
            expect(savedLink.expiresAt.getTime() - savedLink.createdAt.getTime()).toBe(SEVEN_DAYS_MS);
        });

        it("uses a custom TTL", async (): Promise<void> => {
            vi.mocked(linkRepository.insert).mockResolvedValue(true);

            await linkService.create("https://google.com", 1000);

            const savedLink: ILink = vi.mocked(linkRepository.insert).mock.calls[0][0];
            expect(savedLink.expiresAt.getTime() - savedLink.createdAt.getTime()).toBe(1000);
        });

        it("returns an 8-character code", async (): Promise<void> => {
            vi.mocked(linkRepository.insert).mockResolvedValue(true);

            const code: string = await linkService.create("https://google.com");

            expect(code).toMatch(/^[A-Za-z0-9]{8}$/);
        });

        it("retries when the code already exists", async (): Promise<void> => {
            vi.mocked(linkRepository.insert)
                .mockResolvedValueOnce(false)
                .mockResolvedValueOnce(true);

            await linkService.create("https://google.com");

            expect(linkRepository.insert).toHaveBeenCalledTimes(2);
        });

        it("throws after 5 failed attempts", async (): Promise<void> => {
            vi.mocked(linkRepository.insert).mockResolvedValue(false);

            await expect(linkService.create("https://google.com")).rejects.toThrow(LinkCodeGenerationError);
            expect(linkRepository.insert).toHaveBeenCalledTimes(5);
        });
    });

    describe("resolve", (): void => {
        it("throws when the link does not exist", async (): Promise<void> => {
            vi.mocked(linkRepository.findOne).mockResolvedValue(null);

            await expect(linkService.resolve("abc")).rejects.toThrow(LinkNotFoundError);
        });

        it("removes the link and throws when expired", async (): Promise<void> => {
            vi.mocked(linkRepository.findOne).mockResolvedValue({
                url: "https://google.com",
                shortUrl: "abc",
                createdAt: new Date(0),
                expiresAt: new Date(Date.now() - 1000),
            });

            await expect(linkService.resolve("abc")).rejects.toThrow(LinkExpiredError);
            expect(linkRepository.remove).toHaveBeenCalledWith("abc");
        });

        it("returns the original URL when valid", async (): Promise<void> => {
            vi.mocked(linkRepository.findOne).mockResolvedValue({
                url: "https://google.com",
                shortUrl: "abc",
                createdAt: new Date(),
                expiresAt: new Date(Date.now() + 60_000),
            });

            await expect(linkService.resolve("abc")).resolves.toBe("https://google.com");
        });
    });
});
