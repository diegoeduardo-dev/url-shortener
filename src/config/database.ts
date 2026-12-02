import {Collection, Db, MongoClient} from "mongodb";
import { ILink } from "../types/ILink";

const client: MongoClient = new MongoClient(process.env.MongoConnectionURI || "mongodb://localhost:27017");
const database: Db = client.db(process.env.MongoDatabaseName)
const collection: Collection<ILink> = database.collection<ILink>(process.env.MongoCollection || "url");

async function connect(): Promise<void> {
    try {
        await client.connect();
        await collection.createIndex({ shortUrl: 1 }, { unique: true }, undefined);
        console.log("Connected to MongoDB");
    } catch (err) {
        console.error("Failed to connect to MongoDB:", err);
        process.exit(1);
    }
}

export { collection, connect }