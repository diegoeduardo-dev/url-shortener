import { randomInt } from "node:crypto";
import { ILink } from "../types/ILink";
import * as linkRepository from "../repositories/link.repository";
import { InvalidUrlError, LinkCodeGenerationError, LinkExpiredError, LinkNotFoundError } from "../errors/link.errors";

const ALPHABET: string = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const DEFAULT_CODE_LENGTH: number = 8;
const DEFAULT_TTL_MS: number = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_RETRIES: number = 5;

export async function create(rawUrl: string, ttlMs: number = DEFAULT_TTL_MS): Promise<string> {
    const url: string = validateUrl(rawUrl);

    for (let attempt: number = 0; attempt < MAX_RETRIES; attempt++) {
        const shortUrl: string = generateChar();
        const now: number = Date.now();

        const newLink: ILink = {
            url,
            shortUrl,
            createdAt: new Date(now),
            expiresAt: new Date(now + ttlMs),
        };

        if (await linkRepository.insert(newLink)) {
            return shortUrl;
        }
    }

    throw new LinkCodeGenerationError('Could not generate a shortened link after multiple attempts.');
}

export async function resolve(shortUrl: string): Promise<string> {
    const link: ILink | null = await linkRepository.findOne(shortUrl);

    if (!link) {
        throw new LinkNotFoundError('URL not found.');
    }

    if (link.expiresAt < new Date()) {
        await linkRepository.remove(shortUrl);
        throw new LinkExpiredError('This URL has expired.');
    }

    return link.url;
}

function generateChar(length: number = DEFAULT_CODE_LENGTH): string {
    let result: string = '';

    for (let i: number = 0; i < length; i++) {
        result += ALPHABET[randomInt(ALPHABET.length)];
    }

    return result;
}

function validateUrl(rawUrl: string): string {
    let parsed: URL;

    try {
        parsed = new URL(rawUrl);
    } catch {
        throw new InvalidUrlError('Invalid URL.');
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new InvalidUrlError('Only URLs with the HTTP or HTTPS protocol are allowed.');
    }

    return parsed.toString();
}