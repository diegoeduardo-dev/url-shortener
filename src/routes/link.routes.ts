import { Router, Request, Response } from "express";
import * as linkService from "../services/link.service";

export const router: Router = Router();

router.get("/:shortUrl", async (req: Request, res: Response): Promise<void> => {
    const url: string = await linkService.resolve(req.params.shortUrl);
    res.redirect(url);
});


router.post("/shortenUrl", async (req: Request, res: Response): Promise<void> => {
    const { url } = req.body ?? {};

    if (typeof url !== "string") {
        res.status(400).json({ error: '"url" is required.' });
        return;
    }

    const shortUrl: string = await linkService.create(url);

    res.status(201).json({
        shortUrl,
        link: `${req.protocol}://${req.get("host")}/${shortUrl}`,
    });

});
