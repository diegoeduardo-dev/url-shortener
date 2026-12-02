import { ILink} from "../types/ILink";
import { collection } from "../config/database";
import { DeleteResult, MongoServerError } from "mongodb";

const MONGO_DUPLICATE_KEY_ERROR = 11000;

export async function insert(link: ILink): Promise<boolean> {
    try {
        await collection.insertOne(link);
        return true;
    } catch (error) {
        const isDuplicateKey: boolean =
            error instanceof MongoServerError && error.code === MONGO_DUPLICATE_KEY_ERROR;

        if (!isDuplicateKey) {
            throw error;
        }

        return false;
    }
}

export async function findOne(shortUrl: string): Promise<ILink | null> {
    return await collection.findOne({ shortUrl });
}

export async function remove(shortUrl: string): Promise<DeleteResult> {
    return await collection.deleteOne({ shortUrl });
}

