import { Response } from "express";
import { PageModel, PageSlug } from "../models/page.model";
import { PAGE_DEFAULTS } from "../data/pageDefaults";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import { ApiError } from "../utils/apiError";
import { AuthRequest } from "../middlewares/auth.middleware";

const VALID_SLUGS: PageSlug[] = ["about", "privacy", "terms"];

export class PageController {
  // Public — anyone can read
  getPublic = asyncHandler(async (req: AuthRequest, res: Response) => {
    const slug = req.params.slug as PageSlug;
    if (!VALID_SLUGS.includes(slug)) throw ApiError.notFound("Page not found");

    let page = await PageModel.findOne({ slug });
    if (!page) {
      // First read — seed with your exact existing content
      page = await PageModel.create({ slug, data: PAGE_DEFAULTS[slug] });
    }
    return ok(res, { slug: page.slug, data: page.data, updatedAt: page.updatedAt });
  });

  // Admin — list all managed pages
  listAll = asyncHandler(async (_req: AuthRequest, res: Response) => {
    const pages = await Promise.all(
      VALID_SLUGS.map(async (slug) => {
        let page = await PageModel.findOne({ slug });
        if (!page) page = await PageModel.create({ slug, data: PAGE_DEFAULTS[slug] });
        return { slug: page.slug, data: page.data, updatedAt: page.updatedAt };
      })
    );
    return ok(res, { pages });
  });

  // Admin — update one page's structured data
  update = asyncHandler(async (req: AuthRequest, res: Response) => {
    const slug = req.params.slug as PageSlug;
    if (!VALID_SLUGS.includes(slug)) throw ApiError.notFound("Page not found");

    const page = await PageModel.findOneAndUpdate(
      { slug },
      { data: req.body.data, updatedBy: req.user!.id },
      { new: true, upsert: true }
    );

    return ok(res, { slug: page.slug, data: page.data, updatedAt: page.updatedAt }, "Page updated");
  });
}