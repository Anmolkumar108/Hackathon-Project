import { Router } from "express";
import { requireAuth } from "../../common/middleware/auth";
import { validate } from "../../common/middleware/validate";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { sendSuccess } from "../../common/utils/response";
import {
  addressIdParamSchema,
  createAddressSchema,
  updateAddressSchema,
  updatePasswordSchema,
  updateProfileSchema,
} from "./users.schema";
import * as usersService from "./users.service";

const router = Router();
router.use(requireAuth);

router.patch(
  "/me",
  validate({ body: updateProfileSchema }),
  asyncHandler(async (req, res) => {
    const result = await usersService.updateProfile(req.user!.id, req.body);
    sendSuccess(res, result, "Profile updated");
  })
);

router.patch(
  "/me/password",
  validate({ body: updatePasswordSchema }),
  asyncHandler(async (req, res) => {
    const result = await usersService.updatePassword(req.user!.id, req.body);
    sendSuccess(res, result, "Password updated");
  })
);

router.get(
  "/me/addresses",
  asyncHandler(async (req, res) => {
    const result = await usersService.listAddresses(req.user!.id);
    sendSuccess(res, result);
  })
);

router.post(
  "/me/addresses",
  validate({ body: createAddressSchema }),
  asyncHandler(async (req, res) => {
    const result = await usersService.createAddress(req.user!.id, req.body);
    sendSuccess(res, result, "Address added", 201);
  })
);

router.patch(
  "/me/addresses/:id",
  validate({ params: addressIdParamSchema, body: updateAddressSchema }),
  asyncHandler(async (req, res) => {
    const result = await usersService.updateAddress(
      req.user!.id,
      req.params.id as string,
      req.body
    );
    sendSuccess(res, result, "Address updated");
  })
);

router.delete(
  "/me/addresses/:id",
  validate({ params: addressIdParamSchema }),
  asyncHandler(async (req, res) => {
    const result = await usersService.deleteAddress(req.user!.id, req.params.id as string);
    sendSuccess(res, result, "Address deleted");
  })
);

export default router;