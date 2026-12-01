import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { NotFoundError } from "../../common/errors/AppError";
import { validate } from "../../common/middleware/validate";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { sendSuccess } from "../../common/utils/response";

const router = Router();

const slugParamSchema = z.object({
  slug: z.string().min(1),
});

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { products: { where: { isActive: true } } },
        },
        children: {
          select: { id: true, name: true, slug: true, imageUrl: true },
        },
      },
    });

    sendSuccess(res, {
      categories: categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description ?? null,
        imageUrl: cat.imageUrl ?? null,
        parentId: cat.parentId ?? null,
        productCount: cat._count.products,
        children: cat.children,
      })),
    });
  })
);

router.get(
  "/:slug",
  validate({ params: slugParamSchema }),
  asyncHandler(async (req, res) => {
    const category = await prisma.category.findUnique({
      where: { slug: (req.params.slug as string) },
      include: {
        _count: {
          select: { products: { where: { isActive: true } } },
        },
        parent: {
          select: { id: true, name: true, slug: true },
        },
        children: {
          select: { id: true, name: true, slug: true, imageUrl: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundError("Category not found", "CATEGORY_NOT_FOUND");
    }

    sendSuccess(res, {
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description ?? null,
        imageUrl: category.imageUrl ?? null,
        parentId: category.parentId ?? null,
        productCount: category._count.products,
        parent: category.parent,
        children: category.children,
      },
    });
  })
);

export default router;